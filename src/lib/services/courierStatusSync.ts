import "server-only";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { requestExternalOrderFulfillment } from "@/integrations/fulfillment/requestFulfillment";
import {
  PathaoService,
  type PathaoOrderInfo,
} from "@/lib/delivery/pathao";
import { SteadfastService } from "@/lib/delivery/steadfast";

// Per-run cap: the sync calls the courier API once per order, so keep a bulk
// selection from stalling the request for minutes.
export const COURIER_SYNC_MAX_ORDERS = 200;

export interface CourierSyncOrderResult {
  orderId: string;
  invoiceId: string;
  courier: "pathao" | "steadfast";
  courierStatus?: string;
  previousOrderStatus?: string;
  newOrderStatus?: string;
  skipped?: string;
  error?: string;
}

/**
 * What a courier status means for our order. Mirrors the Pathao webhook's
 * EventKind; the same guarded transitions are applied here when the webhook
 * could not deliver (e.g. it was never wired up) and staff trigger a sync.
 */
type SyncEventKind =
  | "progress" // parcel moving; order status unchanged
  | "delivered"
  | "partial"
  | "return_started"
  | "returned"
  | "cancelled";

// Map the Pathao order-status strings returned by GET /orders/{id} onto the
// webhook event kinds. Tolerant on purpose: an unknown status must never move
// the order, only refresh courier_status.
function classifyPathaoStatus(raw?: string): SyncEventKind {
  const status = (raw || "").toLowerCase().replace(/[\s-]+/g, "_");
  if (!status) return "progress";
  if (status.includes("fail")) return "progress";
  if (status.includes("partial")) return "partial";
  if (status.includes("return")) {
    // Mid-return statuses (return created / in transit) mean the parcel is on
    // its way back, not back yet.
    if (status.includes("transit") || status.includes("created") || status.includes("request")) {
      return "return_started";
    }
    return "returned";
  }
  if (status.includes("cancel")) return "cancelled";
  if (status.includes("deliver")) return "delivered";
  return "progress";
}

// Steadfast status → webhook event kind, so tracking history and COD review
// flags land the same way they do for webhook events.
function classifySteadfastKind(raw: string): SyncEventKind {
  switch (raw.toLowerCase()) {
    case "delivered":
      return "delivered";
    case "partial_delivered":
      return "partial";
    case "returned":
    case "partial_returned":
    case "damaged":
    case "rejected":
      return "returned";
    case "in_review":
      return "return_started";
    case "cancelled":
      return "cancelled";
    default:
      return "progress";
  }
}

// Mirrors mapSteadfastStatusToOrderStatus in the Steadfast webhook route so a
// synced status lands exactly where the webhook would have put it.
function mapSteadfastStatusToOrderStatus(
  steadfastStatus: string,
  currentSteadfastStatus?: string
): string {
  switch (steadfastStatus.toLowerCase()) {
    case "pending":
      return "in_courier";
    case "delivered":
      return "delivered";
    case "partial_delivered":
      return "partially_returned";
    case "cancelled":
      return "cancelled";
    case "returned":
      return "returned";
    case "partial_returned":
      return "partially_returned";
    case "damaged":
      return "damaged";
    case "hold":
      return "in_courier";
    case "in_transit":
      return "in_courier";
    case "rejected":
      return "returned";
    case "in_review":
      return currentSteadfastStatus === "pending"
        ? "pending_return"
        : "in_courier";
    case "unknown":
      return "in_courier";
    default:
      return "in_courier";
  }
}

function eventTime(raw?: string | null): Date {
  const parsed = raw ? new Date(raw) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date();
}

/** Applies one synced courier status to one order, mirroring the webhooks. */
async function applySyncedStatus(params: {
  orderId: string;
  invoiceId: string;
  courier: "pathao" | "steadfast";
  consignmentId: string;
  // The courier's own status string (Pathao event-style or Steadfast status)
  rawCourierStatus: string;
  kind: SyncEventKind;
  occurredAt: Date;
  courierCharge?: number;
  codReviewed: boolean;
  rawPayload: unknown;
}): Promise<CourierSyncOrderResult> {
  const {
    orderId,
    invoiceId,
    courier,
    consignmentId,
    rawCourierStatus,
    kind,
    occurredAt,
    courierCharge,
    codReviewed,
    rawPayload,
  } = params;

  const order = await OrderModel.findById(orderId).lean();
  if (!order) {
    return {
      orderId,
      invoiceId,
      courier,
      error: "Order not found",
    };
  }

  const previousOrderStatus = order.order_status;
  const result: CourierSyncOrderResult = {
    orderId,
    invoiceId,
    courier,
    courierStatus: rawCourierStatus,
    previousOrderStatus,
  };

  // Nothing to do when the courier is where we already think it is.
  if ((order.courier_status || "") === rawCourierStatus) {
    result.skipped = `Already synced (courier status "${rawCourierStatus}")`;
    return result;
  }

  await TrackingHistoryModel.create({
    order_id: order._id,
    courier,
    courier_consignment_id: consignmentId,
    notification_type: kind === "progress" ? "tracking_update" : "delivery_status",
    status: rawCourierStatus,
    tracking_message: `Courier sync: ${courier} status "${rawCourierStatus}"`,
    updated_at: occurredAt,
    webhook_received_at: new Date(),
    raw_payload: rawPayload,
  });

  // The order_status transitions below follow the webhook rules: an event only
  // moves an order sitting in the status that event can legally leave from.
  // The update is guarded on the status we read so a webhook landing mid-sync
  // cannot be clobbered.
  const set: Record<string, unknown> = {
    courier_status: rawCourierStatus,
    [`${courier}_status`]: rawCourierStatus,
  };
  if (courier === "pathao") set.pathao_last_event_at = occurredAt;

  let newOrderStatus: string | undefined;
  let completed = false;

  if (courier === "steadfast") {
    // Steadfast webhook sets the mapped status for every delivery event, with
    // an auto-complete branch when a delivered parcel was still in_courier.
    const mapped = mapSteadfastStatusToOrderStatus(rawCourierStatus, order.steadfast_status);
    if (rawCourierStatus.toLowerCase() === "delivered" && previousOrderStatus === "in_courier") {
      const due = order.due_amount ?? 0;
      Object.assign(set, {
        order_status: "completed",
        completed_at: new Date(),
        delivered_at: occurredAt,
        paid_amount: (order.paid_amount ?? 0) + Math.max(0, due),
        due_amount: 0,
      });
      newOrderStatus = "completed";
      completed = true;
    } else {
      set.order_status = mapped;
      newOrderStatus = mapped;
      if (rawCourierStatus.toLowerCase() === "returned") set.returned_at = occurredAt;
      if (rawCourierStatus.toLowerCase() === "partial_returned") set.partially_returned_at = occurredAt;
      if (rawCourierStatus.toLowerCase() === "damaged") set.damaged_at = occurredAt;
      if (rawCourierStatus.toLowerCase() === "cancelled") set.cancelled_at = occurredAt;
      if (rawCourierStatus.toLowerCase() === "in_review") set.pending_return_initiated_at = occurredAt;
    }
    if (typeof courierCharge === "number") set.courier_charge_to_me = courierCharge;
    // Webhook marks COD finalized for every delivery status except in_review.
    if (rawCourierStatus.toLowerCase() !== "in_review") {
      set.cod_change = true;
      set.cod_changed_at = new Date();
    }
  } else {
    // Pathao webhook applies guarded transitions.
    switch (kind) {
      case "delivered":
        if (previousOrderStatus === "in_courier") {
          const due = order.due_amount ?? 0;
          Object.assign(set, {
            order_status: "completed",
            completed_at: new Date(),
            delivered_at: occurredAt,
            paid_amount: (order.paid_amount ?? 0) + Math.max(0, due),
            due_amount: 0,
          });
          newOrderStatus = "completed";
          completed = true;
        }
        break;
      case "partial":
        if (["in_courier", "pending_return"].includes(previousOrderStatus)) {
          Object.assign(set, {
            order_status: "partially_returned",
            partially_returned_at: occurredAt,
          });
          newOrderStatus = "partially_returned";
        }
        break;
      case "return_started":
        if (previousOrderStatus === "in_courier") {
          Object.assign(set, {
            order_status: "pending_return",
            pending_return_initiated_at: occurredAt,
          });
          newOrderStatus = "pending_return";
        }
        break;
      case "returned":
        if (["in_courier", "pending_return", "partially_returned"].includes(previousOrderStatus)) {
          Object.assign(set, {
            order_status: "returned",
            returned_at: occurredAt,
          });
          newOrderStatus = "returned";
        }
        break;
      case "cancelled":
        if (previousOrderStatus === "in_courier") {
          Object.assign(set, {
            order_status: "cancelled",
            cancelled_at: occurredAt,
          });
          newOrderStatus = "cancelled";
        }
        break;
      default:
        break;
    }
    if (typeof courierCharge === "number") set.courier_charge_to_me = courierCharge;
    if (codReviewed) {
      set.cod_change = true;
      set.cod_changed_at = new Date();
    }
  }

  const updated = await OrderModel.findOneAndUpdate(
    {
      _id: order._id,
      order_status: previousOrderStatus,
    },
    { $set: set },
    { new: true },
  );

  if (!updated) {
    result.skipped = "Order changed while syncing; skipped to avoid overwriting";
    return result;
  }

  result.newOrderStatus = updated.order_status;

  if (completed) {
    if (order.customer) {
      await CustomerModel.findByIdAndUpdate(order.customer, {
        $inc: { total_completed_order: 1 },
      });
    }
    await requestExternalOrderFulfillment({
      orderId: updated._id,
      trigger: `${courier}_webhook`,
    });
  }

  return result;
}

async function syncPathaoOrder(
  order: any
): Promise<CourierSyncOrderResult> {
  const base: CourierSyncOrderResult = {
    orderId: order._id.toString(),
    invoiceId: order.invoice_id,
    courier: "pathao",
  };
  try {
    const pathao = await PathaoService.getInstance(order.pathao_account_id || undefined);
    const info: PathaoOrderInfo = await pathao.getOrder(order.pathao_consignment_id);
    const rawStatus = info.order_status || "";
    if (!rawStatus) {
      return { ...base, skipped: "Pathao returned no status" };
    }
    return await applySyncedStatus({
      orderId: base.orderId,
      invoiceId: base.invoiceId,
      courier: "pathao",
      consignmentId: order.pathao_consignment_id,
      rawCourierStatus: rawStatus,
      kind: classifyPathaoStatus(rawStatus),
      occurredAt: eventTime(info.updated_at),
      courierCharge: typeof info.delivery_fee === "number" ? info.delivery_fee : undefined,
      codReviewed: ["delivered", "partial", "returned"].includes(
        classifyPathaoStatus(rawStatus)
      ),
      rawPayload: info,
    });
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Pathao sync failed",
    };
  }
}

async function syncSteadfastOrder(
  order: any,
  accountIds: string[]
): Promise<CourierSyncOrderResult> {
  const base: CourierSyncOrderResult = {
    orderId: order._id.toString(),
    invoiceId: order.invoice_id,
    courier: "steadfast",
  };
  try {
    // The order does not record which Steadfast account sent it, so ask each
    // active account until one knows the consignment.
    let lastError = "No active Steadfast account";
    for (const accountId of accountIds) {
      const steadfast = await SteadfastService.getInstance(accountId);
      try {
        const info = await steadfast.checkStatus(order.steadfast_consignment_id);
        const rawStatus = info.status || "";
        if (!rawStatus) {
          lastError = "Steadfast returned no status";
          continue;
        }
        return await applySyncedStatus({
          orderId: base.orderId,
          invoiceId: base.invoiceId,
          courier: "steadfast",
          consignmentId: String(order.steadfast_consignment_id),
          rawCourierStatus: rawStatus,
          kind: classifySteadfastKind(rawStatus),
          occurredAt: eventTime(info.updated_at),
          courierCharge:
            typeof info.delivery_charge === "number" ? info.delivery_charge : undefined,
          codReviewed: false,
          rawPayload: info,
        });
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Steadfast sync failed";
      }
    }
    return { ...base, error: lastError };
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Steadfast sync failed",
    };
  }
}

/**
 * Re-reads the live courier status for the given orders and applies the same
 * status transitions the Pathao/Steadfast webhooks would have applied. Use
 * when webhook events were missed (e.g. the webhook was not connected), so
 * orders stuck in an older status catch up with the courier panel.
 */
export async function syncOrdersWithCourier(
  orderIds: string[]
): Promise<{ results: CourierSyncOrderResult[]; syncedAt: Date }> {
  await connectToDatabase();

  const uniqueIds = Array.from(new Set(orderIds)).slice(0, COURIER_SYNC_MAX_ORDERS);

  const orders = await OrderModel.find({
    _id: { $in: uniqueIds },
    $or: [
      { pathao_consignment_id: { $exists: true, $ne: null } },
      { steadfast_consignment_id: { $exists: true, $ne: null } },
    ],
  }).lean();

  const results: CourierSyncOrderResult[] = [];

  // Orders the filter dropped: never sent to a courier, nothing to sync.
  const foundIds = new Set(orders.map((order) => order._id.toString()));
  for (const id of uniqueIds) {
    if (!foundIds.has(id)) {
      results.push({
        orderId: id,
        invoiceId: "",
        courier: "pathao",
        skipped: "No courier consignment on this order",
      });
    }
  }

  const steadfastAccounts = await SteadfastService.getActiveAccounts();
  const accountIds = steadfastAccounts.map((account) => account.id);

  // Sequential on purpose: courier APIs rate-limit, and bulk selections are
  // small enough that per-order latency is acceptable.
  for (const order of orders) {
    if (order.pathao_consignment_id) {
      results.push(await syncPathaoOrder(order));
    } else if (order.steadfast_consignment_id) {
      results.push(await syncSteadfastOrder(order, accountIds));
    }
  }

  return { results, syncedAt: new Date() };
}
