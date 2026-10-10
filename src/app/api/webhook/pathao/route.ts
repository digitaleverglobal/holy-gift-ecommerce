import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import type { IDeliveryPartnerAccount } from "@/features/admin/deliveryPartners/types/deliveryPartners.types";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { requestExternalOrderFulfillment } from "@/integrations/fulfillment/requestFulfillment";
import { reduceStockForOrder } from "@/lib/services/stockService";

const SIGNATURE_HEADER = "x-pathao-signature";
const INTEGRATION_SECRET_HEADER = "X-Pathao-Merchant-Webhook-Integration-Secret";

interface PathaoWebhookPayload {
  event?: string;
  consignment_id?: string;
  merchant_order_id?: string;
  store_id?: number;
  updated_at?: string;
  timestamp?: string;
  delivery_fee?: number;
  collected_amount?: number;
  reason?: string;
  invoice_id?: string;
  return_consignment_id?: string;
  return_type?: string;
}

type EventKind =
  | "progress" // parcel moving; order status unchanged
  | "info" // no status meaning (order.updated, order.paid)
  | "delivered"
  | "partial"
  | "return_started"
  | "returned"
  | "cancelled";

// Pathao event → what it means for our order. Mirrors the Steadfast webhook:
// delivered completes the order, returns and cancellations move it out of
// courier, and in-flight events only update the courier status.
const EVENT_KINDS: Record<string, { kind: EventKind; label: string }> = {
  "order.created": { kind: "progress", label: "Order created" },
  "order.updated": { kind: "info", label: "Order updated" },
  "order.pickup-requested": { kind: "progress", label: "Pickup requested" },
  "order.assigned-for-pickup": { kind: "progress", label: "Assigned for pickup" },
  "order.picked": { kind: "progress", label: "Picked up" },
  "order.pickup-failed": { kind: "progress", label: "Pickup failed" },
  "order.pickup-cancelled": { kind: "cancelled", label: "Pickup cancelled" },
  "order.at-the-sorting-hub": { kind: "progress", label: "At the sorting hub" },
  "order.in-transit": { kind: "progress", label: "In transit" },
  "order.received-at-last-mile-hub": { kind: "progress", label: "Received at last mile hub" },
  "order.assigned-for-delivery": { kind: "progress", label: "Assigned for delivery" },
  "order.delivered": { kind: "delivered", label: "Delivered" },
  "order.partial-delivery": { kind: "partial", label: "Partially delivered" },
  "order.returned": { kind: "return_started", label: "Return started" },
  "order.delivery-failed": { kind: "progress", label: "Delivery failed" },
  "order.on-hold": { kind: "progress", label: "On hold" },
  "order.paid": { kind: "info", label: "Payment invoice created" },
  "order.paid-return": { kind: "returned", label: "Paid return" },
  "order.exchanged": { kind: "partial", label: "Exchanged" },
  "order.return-id-created": { kind: "return_started", label: "Return ID created" },
  "order.return-in-transit": { kind: "return_started", label: "Return in transit" },
  "order.returned-to-merchant": { kind: "returned", label: "Returned to merchant" },
};

// Outcomes that settle the parcel's money, queued for COD review like Steadfast.
const COD_REVIEW_KINDS = new Set<EventKind>(["delivered", "partial", "returned"]);

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function reply(status: number, body: Record<string, unknown>, integrationSecret?: string) {
  return NextResponse.json(body, {
    status,
    headers: integrationSecret ? { [INTEGRATION_SECRET_HEADER]: integrationSecret } : undefined,
  });
}

/** The Pathao account whose webhook secret Pathao sent back to us. */
async function accountForSignature(signature: string) {
  if (!signature) return null;
  const partner = await DeliveryPartnerModel.findOne({ partner_code: "PATHAO" }).lean();
  return (
    (partner?.accounts as IDeliveryPartnerAccount[] | undefined)?.find(
      (account) => account.webhook_secret && safeEqual(account.webhook_secret, signature),
    ) || null
  );
}

function eventTime(payload: PathaoWebhookPayload) {
  const parsed = payload.timestamp ? new Date(payload.timestamp) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date();
}

export async function POST(request: NextRequest) {
  await connectToDatabase();

  const account = await accountForSignature(request.headers.get(SIGNATURE_HEADER)?.trim() || "");
  if (!account) {
    console.warn("[Pathao Webhook] Rejected request with missing or unknown signature");
    return reply(401, { status: "error", message: "Invalid signature" });
  }
  const integrationSecret = account.webhook_integration_secret || undefined;

  let payload: PathaoWebhookPayload;
  try {
    payload = await request.json();
  } catch {
    return reply(400, { status: "error", message: "Invalid JSON" }, integrationSecret);
  }

  // Pathao's setup check: answer 202 with the integration secret header.
  if (payload.event === "webhook_integration") {
    if (!integrationSecret) {
      console.warn(
        `[Pathao Webhook] Integration check for account "${account.account_name}" but no integration secret is saved`,
      );
    }
    return reply(202, { status: "success", message: "Webhook integrated" }, integrationSecret);
  }

  const event = payload.event || "";
  const mapping = EVENT_KINDS[event];
  if (!mapping || !payload.consignment_id) {
    // Store events and anything new from Pathao: acknowledge and ignore.
    return reply(202, { status: "ignored", event }, integrationSecret);
  }

  try {
    const accountId = account._id.toString();
    const occurredAt = eventTime(payload);
    let order = await OrderModel.findOne({ pathao_consignment_id: payload.consignment_id });

    // A send that timed out on our side but succeeded at Pathao: link the
    // parcel to the order that is still locked for it. Only order.created
    // qualifies, so a late event from an older, unlinked parcel with the same
    // merchant order ID cannot attach itself to a new send.
    if (!order && event === "order.created" && payload.merchant_order_id) {
      const pending = await OrderModel.findOneAndUpdate(
        {
          pathao_merchant_order_id: payload.merchant_order_id,
          pathao_account_id: accountId,
          pathao_send_started_at: { $exists: true, $ne: null },
          pathao_consignment_id: { $exists: false },
          steadfast_consignment_id: { $exists: false },
          order_status: "confirmed",
        },
        {
          $set: {
            pathao_consignment_id: payload.consignment_id,
            pathao_sent_at: occurredAt,
            courier: "pathao",
            courier_inv_id: payload.consignment_id,
            courier_status: event,
            order_status: "in_courier",
            courier_submitted_at: occurredAt,
          },
          $unset: { pathao_send_started_at: "" },
        },
        { new: true },
      );
      if (pending) {
        await reduceStockForOrder(pending._id);
        console.info(
          `[Pathao Webhook] Linked consignment ${payload.consignment_id} to order ${pending.invoice_id} after a send timeout`,
        );
        order = pending;
      }
    }

    if (!order) {
      // Includes test events from the Pathao panel with sample IDs.
      return reply(202, { status: "ignored", message: "No order for this consignment" }, integrationSecret);
    }

    const message = [`Pathao: ${mapping.label}`, payload.reason].filter(Boolean).join(" - ");
    await TrackingHistoryModel.create({
      order_id: order._id,
      courier: "pathao",
      courier_consignment_id: payload.consignment_id,
      notification_type: mapping.kind === "progress" || mapping.kind === "info" ? "tracking_update" : "delivery_status",
      status: event,
      tracking_message: message,
      updated_at: occurredAt,
      raw_payload: payload,
    });

    // Events can arrive out of order; an older one must not undo a newer one.
    if (order.pathao_last_event_at && occurredAt < order.pathao_last_event_at) {
      return reply(202, { status: "success", message: "Older event recorded only" }, integrationSecret);
    }

    const set: Record<string, unknown> = {
      pathao_status: event,
      courier_status: event,
      pathao_last_event_at: occurredAt,
    };
    if (typeof payload.delivery_fee === "number") {
      set.pathao_delivery_fee = payload.delivery_fee;
      set.courier_charge_to_me = payload.delivery_fee;
    }
    if (typeof payload.collected_amount === "number") set.pathao_collected_amount = payload.collected_amount;
    if (payload.invoice_id) set.pathao_payment_invoice_id = payload.invoice_id;
    if (payload.return_consignment_id) set.pathao_return_consignment_id = payload.return_consignment_id;
    if (COD_REVIEW_KINDS.has(mapping.kind)) {
      set.cod_change = true;
      set.cod_changed_at = new Date();
    }

    const current = order.order_status;
    let completed = false;
    switch (mapping.kind) {
      case "delivered":
        if (current === "in_courier") {
          const due = order.due_amount ?? 0;
          Object.assign(set, {
            order_status: "completed",
            completed_at: new Date(),
            delivered_at: occurredAt,
            paid_amount: (order.paid_amount ?? 0) + Math.max(0, due),
            due_amount: 0,
          });
          completed = true;
        }
        break;
      case "partial":
        if (["in_courier", "pending_return"].includes(current)) {
          Object.assign(set, { order_status: "partially_returned", partially_returned_at: occurredAt });
        }
        break;
      case "return_started":
        if (current === "in_courier") {
          Object.assign(set, { order_status: "pending_return", pending_return_initiated_at: occurredAt });
        }
        break;
      case "returned":
        if (["in_courier", "pending_return", "partially_returned"].includes(current)) {
          Object.assign(set, { order_status: "returned", returned_at: occurredAt });
        }
        break;
      case "cancelled":
        if (current === "in_courier") {
          Object.assign(set, { order_status: "cancelled", cancelled_at: occurredAt });
        }
        break;
      default:
        break;
    }

    // Only apply if no newer event landed while this one was processed.
    const updated = await OrderModel.findOneAndUpdate(
      {
        _id: order._id,
        $or: [
          { pathao_last_event_at: { $exists: false } },
          { pathao_last_event_at: null },
          { pathao_last_event_at: { $lte: occurredAt } },
        ],
      },
      { $set: set },
      { new: true },
    );

    if (updated && completed) {
      if (order.customer) {
        await CustomerModel.findByIdAndUpdate(order.customer, { $inc: { total_completed_order: 1 } });
      }
      await requestExternalOrderFulfillment({ orderId: updated._id, trigger: "pathao_webhook" });
    }

    return reply(
      202,
      { status: "success", order_id: order._id.toString(), event, order_status: updated?.order_status },
      integrationSecret,
    );
  } catch (error) {
    console.error("[Pathao Webhook] Failed to process event", {
      event,
      consignment_id: payload.consignment_id,
      error: error instanceof Error ? error.message : error,
    });
    return reply(500, { status: "error", message: "Internal server error" }, integrationSecret);
  }
}
