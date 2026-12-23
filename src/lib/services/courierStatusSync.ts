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
import {
  classifySteadfastStatus,
  isSteadfastFinal,
  planSteadfastTransition,
  STEADFAST_RETURN_REQUEST,
} from "@/lib/delivery/steadfastStatus";

// Per-run cap: the sync calls the courier API once per order, so keep a bulk
// selection from stalling the request for minutes.
export const COURIER_SYNC_MAX_ORDERS = 200;

export interface CourierSyncOrderResult {
  orderId: string;
  invoiceId: string;
  courier: "pathao" | "steadfast";
  courierStatus?: string;
  /** True when the courier's status differs from what was stored before this sync. */
  courierChanged?: boolean;
  previousOrderStatus?: string;
  newOrderStatus?: string;
  /** Dry run only: the order_status this sync would move the order to. */
  plannedOrderStatus?: string;
  /** Dry run only: true when this sync would mark the order completed (money moves). */
  wouldComplete?: boolean;
  skipped?: string;
  error?: string;
}

/**
 * How a sync run may touch orders.
 * - full (default): the same behaviour as the webhook (status, stage, money).
 * - status_only: only courier_status is written. Order stage, payments, customer
 *   counts and fulfillment are left alone. Used for backfilling old orders.
 * - dry_run: nothing is written; the result reports what would change.
 */
export interface CourierSyncOptions {
  mode?: "full" | "status_only" | "dry_run";
  /** Skip Steadfast orders with no recorded booking account (never guess one). */
  requireKnownAccount?: boolean;
  /** Pause between courier API calls, in milliseconds. */
  delayMs?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

// Steadfast status → event kind, for the tracking history record only; the
// order move itself comes from planSteadfastTransition.
function classifySteadfastKind(raw: string): SyncEventKind {
  switch (classifySteadfastStatus(raw)) {
    case "delivered":
      return "delivered";
    case "partial":
      return "partial";
    case "returned":
    case "damaged":
      return "returned";
    case "cancelled":
      return "cancelled";
    default:
      return "progress";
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
  options: CourierSyncOptions;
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
    options,
  } = params;
  const mode = options.mode ?? "full";

  const order = await OrderModel.findById(orderId).lean();
  if (!order) {
    return {
      orderId,
      invoiceId,
      courier,
      error: "Order not found",
    };
  }

  // An open Steadfast cancellation request keeps its "Return Request" status
  // while Steadfast still reports the parcel in flight. A confirmed outcome
  // (delivered, cancelled, ...) falls through and replaces it.
  if (
    courier === "steadfast" &&
    order.courier_status === STEADFAST_RETURN_REQUEST &&
    classifySteadfastStatus(rawCourierStatus) === "in_flight"
  ) {
    return {
      orderId,
      invoiceId,
      courier,
      courierStatus: rawCourierStatus,
      previousOrderStatus: order.order_status,
      skipped: `Return request open; Steadfast still "${rawCourierStatus}"`,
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

  // Nothing to do when the courier is where we already think it is, unless the
  // order stage still lags behind that status (e.g. an earlier status-only run
  // stored "delivered" without moving the order).
  const stageLagsBehind =
    courier === "steadfast" &&
    !!planSteadfastTransition(rawCourierStatus, previousOrderStatus).orderStatus;
  if ((order.courier_status || "") === rawCourierStatus && !stageLagsBehind) {
    result.skipped = `Already synced (courier status "${rawCourierStatus}")`;
    return result;
  }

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
    // Same guarded rules as the Steadfast webhook: only confirmed outcomes
    // move an order, and only out of an active courier status
    const plan = planSteadfastTransition(rawCourierStatus, previousOrderStatus);
    if (plan.complete) {
      const due = order.due_amount ?? 0;
      Object.assign(set, {
        completed_at: new Date(),
        paid_amount: (order.paid_amount ?? 0) + Math.max(0, due),
        due_amount: 0,
      });
      completed = true;
    }
    if (plan.orderStatus) {
      set.order_status = plan.orderStatus;
      newOrderStatus = plan.orderStatus;
      if (plan.timestampField) set[plan.timestampField] = occurredAt;
    } else {
      result.skipped = plan.reason;
    }
    if (typeof courierCharge === "number") set.courier_charge_to_me = courierCharge;
    // COD is final only on a confirmed outcome, never on a rider's report
    if (isSteadfastFinal(rawCourierStatus)) {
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

  // Reached only when the stored courier status differs (see the early return above)
  result.courierChanged = true;

  if (mode === "status_only") {
    // Backfill: keep only the courier status. Stage, money, customer counts and
    // fulfillment are not touched, even when the courier reports a final outcome.
    const courierKey = `${courier}_status`;
    const keep: Record<string, unknown> = {
      courier_status: set.courier_status,
      [courierKey]: set[courierKey],
    };
    for (const key of Object.keys(set)) delete set[key];
    Object.assign(set, keep);
    newOrderStatus = undefined;
    completed = false;
    result.skipped = `Status-only sync: courier "${rawCourierStatus}"; order stays "${previousOrderStatus}"`;
  }

  if (mode === "dry_run") {
    result.plannedOrderStatus = newOrderStatus;
    result.wouldComplete = completed;
    result.skipped = `Dry run: courier "${rawCourierStatus}"` +
      (newOrderStatus ? `, order "${previousOrderStatus}" -> "${newOrderStatus}"` : "") +
      (completed ? " (completes the order and moves money)" : "");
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

  // Only a real move counts as "updated"; a refreshed courier status alone does not
  if (newOrderStatus) {
    result.newOrderStatus = updated.order_status;
  } else {
    result.skipped ??= `Courier status is now "${rawCourierStatus}"; order stays "${previousOrderStatus}"`;
  }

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
  order: any,
  options: CourierSyncOptions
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
      options,
    });
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Pathao sync failed",
    };
  }
}

// Steadfast refuses a key for 60 minutes after 10 failed calls in 5 minutes,
// booking included, so a sync that hits 429 must stop rather than push on.
export const STEADFAST_RATE_LIMITED =
  "Steadfast rate limit reached; sync stopped. Try again in an hour.";

export const STEADFAST_AUTH_STOP =
  "Steadfast rejected the key for this parcel (401); sync stopped to avoid the lockout.";

function isRateLimited(error: unknown): boolean {
  return (error as { response?: { status?: number } })?.response?.status === 429;
}

async function syncSteadfastOrder(
  order: any,
  accountIds: string[],
  options: CourierSyncOptions
): Promise<CourierSyncOrderResult> {
  const base: CourierSyncOrderResult = {
    orderId: order._id.toString(),
    invoiceId: order.invoice_id,
    courier: "steadfast",
  };
  try {
    // Ask the account that booked the parcel. Asking the others answers 401
    // ("not yours"), and those failures count toward Steadfast's lockout, so
    // trying every account is only for older orders that did not record one.
    const bookedWith = order.steadfast_account_id
      ? String(order.steadfast_account_id)
      : null;
    const candidates =
      bookedWith && accountIds.includes(bookedWith) ? [bookedWith] : accountIds;
    if (options.requireKnownAccount && candidates.length !== 1) {
      return { ...base, skipped: "No recorded booking account; not guessing one" };
    }
    let lastError = "No active Steadfast account";
    for (const accountId of candidates) {
      const steadfast = await SteadfastService.getInstance(accountId);
      try {
        if (options.delayMs) await sleep(options.delayMs);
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
          options,
        });
      } catch (error) {
        if (isRateLimited(error)) return { ...base, error: STEADFAST_RATE_LIMITED };
        // A 401 on the only candidate means the key is wrong for this parcel;
        // stop the whole run rather than add more failures to the lockout count.
        if (candidates.length === 1 && (error as { response?: { status?: number } })?.response?.status === 401) {
          return { ...base, error: STEADFAST_AUTH_STOP };
        }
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
  orderIds: string[],
  options: CourierSyncOptions = {}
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
  let steadfastStopped: string | null = null;
  for (const order of orders) {
    if (order.pathao_consignment_id) {
      results.push(await syncPathaoOrder(order, options));
    } else if (order.steadfast_consignment_id) {
      if (steadfastStopped) {
        results.push({
          orderId: order._id.toString(),
          invoiceId: order.invoice_id ?? "",
          courier: "steadfast",
          skipped: steadfastStopped,
        });
        continue;
      }
      const result = await syncSteadfastOrder(order, accountIds, options);
      if (result.error === STEADFAST_RATE_LIMITED || result.error === STEADFAST_AUTH_STOP) {
        steadfastStopped = result.error;
      }
      results.push(result);
    }
  }

  return { results, syncedAt: new Date() };
}
