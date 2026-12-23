import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { WebhookDeadLetterModel } from "@/features/admin/orders/schema/webhookDeadLetterSchema";
import { DatabaseError } from "@/lib/errors/custom-errors";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { reduceStockForOrder } from "@/lib/services/stockService";
import { requestExternalOrderFulfillment } from "@/integrations/fulfillment/requestFulfillment";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import {
  isSteadfastSignatureValid,
  isSteadfastWebhookAuthorized,
} from "@/lib/delivery/steadfastWebhookAuth";
import {
  isSteadfastFinal,
  planSteadfastTransition,
  STEADFAST_RETURN_REQUEST,
} from "@/lib/delivery/steadfastStatus";

// Steadfast webhook payload types
interface SteadfastDeliveryStatusPayload {
  notification_type: "delivery_status";
  consignment_id: number;
  invoice: string;
  cod_amount: number;
  // pending, in_review, hold, delivered, partial_delivered, cancelled,
  // exceptional, unknown, or *_approval_pending; see steadfastStatus.ts
  status: string;
  delivery_charge: number;
  tracking_message: string;
  updated_at: string; // YYYY-MM-DD HH:MM:SS
}

interface SteadfastTrackingUpdatePayload {
  notification_type: "tracking_update";
  consignment_id: number;
  invoice: string;
  tracking_message: string;
  updated_at: string; // YYYY-MM-DD HH:MM:SS
}

// The recipient asked to cancel the parcel (Steadfast "Cancellation requests")
interface SteadfastCancelRequestPayload {
  notification_type: "cancel_request";
  consignment_id: number;
  invoice: string;
  cancel_request_id?: number;
  reason_id?: number;
  note?: string;
  updated_at: string;
}

type SteadfastWebhookPayload =
  | SteadfastDeliveryStatusPayload
  | SteadfastTrackingUpdatePayload
  | SteadfastCancelRequestPayload;

// Steadfast also sends events that carry no delivery status: consignment_update
// (a note or field changed on the parcel) and cancel_request (a cancel request
// raised on the parcel). They are recorded for staff and never move the order.
function describeOtherSteadfastEvent(payload: any): string {
  if (payload.notification_type === "cancel_request") {
    const reason = payload.reason_id ?? "-";
    const note = payload.note ? `, note: ${payload.note}` : "";
    return `Steadfast cancel request #${payload.cancel_request_id ?? "?"} (reason ${reason}${note})`;
  }
  if (payload.notification_type === "consignment_update") {
    const note = payload.values?.note;
    if (note) return `Steadfast consignment update: ${note}`;
    const changed = Array.isArray(payload.changed) ? payload.changed.join(", ") : "";
    return `Steadfast consignment update${changed ? `: ${changed}` : ""}`;
  }
  return `Steadfast event: ${payload.notification_type ?? "unknown"}`;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  // Kept outside the try so the catch block can save it as a dead letter.
  let rawPayload: unknown = null;
  console.log("🚀 [Steadfast Webhook] Starting webhook processing...");

  try {
    await connectToDatabase();
    console.log("✅ [Steadfast Webhook] Database connected");

    // Auth token from the Steadfast account settings (off until one is saved)
    const steadfastPartner = await DeliveryPartnerModel.findOne({
      partner_code: "STEADFAST",
    })
      .select("accounts.auth_token")
      .lean<{ accounts?: Array<{ auth_token?: string }> }>();
    const savedTokens = (steadfastPartner?.accounts ?? []).map(
      (a) => a.auth_token,
    );
    if (
      !isSteadfastWebhookAuthorized(
        request.headers.get("authorization"),
        savedTokens,
      )
    ) {
      console.warn(
        "[Steadfast Webhook] Refused: Authorization header does not match any saved auth token",
      );
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    // Read the raw body first: the signature is computed over these exact bytes
    const rawBody = await request.text();
    if (
      !isSteadfastSignatureValid(
        rawBody,
        request.headers.get("x-signature"),
        savedTokens,
      )
    ) {
      console.warn(
        "[Steadfast Webhook] Refused: X-Signature does not match the saved auth token",
      );
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    // Malformed JSON throws a SyntaxError, which the catch below answers with 400
    const payload: SteadfastWebhookPayload = JSON.parse(rawBody);
    rawPayload = payload;
    console.log(
      "📦 [Steadfast Webhook] Received payload:",
      JSON.stringify(payload, null, 2)
    );

    // Validate payload
    if (
      !payload.notification_type ||
      !payload.consignment_id ||
      !payload.invoice
    ) {
      console.error(
        "❌ [Steadfast Webhook] Invalid payload - missing required fields:",
        {
          notification_type: payload.notification_type,
          consignment_id: payload.consignment_id,
          invoice: payload.invoice,
        }
      );
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid payload - missing required fields",
        },
        { status: 400 }
      );
    }

    console.log("🔍 [Steadfast Webhook] Searching for order with:", {
      consignment_id: payload.consignment_id,
      invoice: payload.invoice,
    });

    // Find order by consignment ID: Steadfast issues one per parcel. The
    // invoice Steadfast echoes back is generated at send time
    // (SteadfastService.generateInvoiceId), and single sends did not store it,
    // so requiring it as well dropped every webhook for those orders (404).
    const order = await OrderModel.findOne({
      steadfast_consignment_id: payload.consignment_id,
    });

    if (
      order &&
      payload.invoice !== order.invoice_id &&
      payload.invoice !== order.steadfast_invoice_id
    ) {
      console.warn("[Steadfast Webhook] Invoice differs from the stored one:", {
        consignment_id: payload.consignment_id,
        payload_invoice: payload.invoice,
        order_invoice: order.invoice_id,
        steadfast_invoice: order.steadfast_invoice_id,
      });
    }

    if (!order) {
      console.error("❌ [Steadfast Webhook] Order not found for:", {
        consignment_id: payload.consignment_id,
        invoice: payload.invoice,
      });
      return NextResponse.json(
        {
          status: "error",
          message: "Order not found for the given consignment ID or invoice",
        },
        { status: 404 }
      );
    }

    console.log("✅ [Steadfast Webhook] Order found:", {
      order_id: order._id,
      invoice_id: order.invoice_id,
      current_order_status: order.order_status,
      current_steadfast_status: order.steadfast_status,
      current_courier_status: order.courier_status,
    });

    // Prepare update object
    let updateData: any = {
      steadfast_status:
        payload.notification_type === "delivery_status"
          ? (payload as SteadfastDeliveryStatusPayload).status
          : order.steadfast_status,
      courier_status:
        payload.notification_type === "delivery_status"
          ? (payload as SteadfastDeliveryStatusPayload).status
          : order.courier_status,
      updated_at: new Date(),
    };

    // Steadfast's public tracking link, when the event carries one; lets
    // orders booked before we saved it pick it up on their next update
    const trackingLink = (payload as { tracking_link?: unknown }).tracking_link;
    if (typeof trackingLink === "string" && /^https:\/\//i.test(trackingLink)) {
      updateData.steadfast_tracking_link = trackingLink.trim();
    }

    console.log(
      "📝 [Steadfast Webhook] Initial update data:",
      JSON.stringify(updateData, null, 2)
    );

    // ---- DELIVERY STATUS HANDLER ----
    // Same rules as the bulk courier sync (lib/delivery/steadfastStatus.ts):
    // only confirmed outcomes move the order, only out of an active courier
    // status, and COD is final only on a confirmed outcome. *_approval_pending
    // is the rider's word, not Steadfast's, so it never settles anything.
    let completed = false;
    if (payload.notification_type === "delivery_status") {
      const deliveryPayload = payload as SteadfastDeliveryStatusPayload;
      const status = String(deliveryPayload.status || "").toLowerCase();
      updateData.steadfast_status = status;
      updateData.courier_status = status;
      if (typeof deliveryPayload.delivery_charge === "number") {
        updateData.courier_charge_to_me = deliveryPayload.delivery_charge;
      }
      if (isSteadfastFinal(status)) {
        updateData.cod_change = true;
        updateData.cod_changed_at = new Date();
      }

      const plan = planSteadfastTransition(status, order.order_status);
      if (plan.orderStatus) {
        updateData.order_status = plan.orderStatus;
        if (plan.timestampField) updateData[plan.timestampField] = new Date();
        if (plan.complete) {
          completed = true;
          const due = order.due_amount ?? 0;
          updateData.completed_at = new Date();
          updateData.paid_amount = (order.paid_amount ?? 0) + Math.max(0, due);
          updateData.due_amount = 0;
        }
      } else {
        console.log("[Steadfast Webhook] Order not moved:", plan.reason);
      }
    }

    // ---- CANCELLATION REQUEST ----
    // An open cancel request shows as "Return Request" while the parcel is
    // still in courier. Nothing else moves: staff decide on Steadfast, and the
    // next delivery status replaces this courier status.
    if (
      payload.notification_type === "cancel_request" &&
      order.order_status === "in_courier"
    ) {
      const cancel = payload as SteadfastCancelRequestPayload;
      const cancelAt = new Date(cancel.updated_at);
      updateData.courier_status = STEADFAST_RETURN_REQUEST;
      updateData.steadfast_return_request = {
        cancel_request_id: cancel.cancel_request_id,
        reason_id: cancel.reason_id,
        note: typeof cancel.note === "string" ? cancel.note : undefined,
        requested_at: Number.isNaN(cancelAt.getTime()) ? new Date() : cancelAt,
        source: "webhook",
      };
    }

    // ---- EVENT ORDER GUARD ----
    // Steadfast can deliver events out of order (e.g. "pending" after
    // "delivered"). An event older than the newest one already applied must
    // not change the courier or order status, as the Pathao webhook does.
    const eventAt = new Date(payload.updated_at);
    const hasEventTime = !Number.isNaN(eventAt.getTime());
    const isStaleDelivery =
      payload.notification_type === "delivery_status" &&
      hasEventTime &&
      !!order.steadfast_last_event_at &&
      eventAt < new Date(order.steadfast_last_event_at);
    if (isStaleDelivery) {
      console.warn("[Steadfast Webhook] Older event than the last applied; status kept:", {
        consignment_id: payload.consignment_id,
        event_at: eventAt,
        last_applied_at: order.steadfast_last_event_at,
        ignored_status: (payload as SteadfastDeliveryStatusPayload).status,
      });
      const keepLink = updateData.steadfast_tracking_link;
      updateData = {
        updated_at: new Date(),
        ...(keepLink ? { steadfast_tracking_link: keepLink } : {}),
      };
      completed = false;
    } else if (payload.notification_type === "delivery_status" && hasEventTime) {
      updateData.steadfast_last_event_at = eventAt;
    }

    // ---- TRACKING HISTORY ----
    console.log("📜 [Steadfast Webhook] Creating tracking history record");

    // A failed history write must not block the order update below: Steadfast
    // retries on 500, and the same failure repeats until the order is stuck.
    const isDeliveryStatus = payload.notification_type === "delivery_status";
    try {
      const trackingHistory = await TrackingHistoryModel.create({
        order_id: order._id,
        consignment_id: payload.consignment_id,
        notification_type: isDeliveryStatus ? "delivery_status" : "tracking_update",
        status: isDeliveryStatus
          ? (payload as SteadfastDeliveryStatusPayload).status
          : undefined,
        tracking_message:
          (payload as { tracking_message?: string }).tracking_message ||
          describeOtherSteadfastEvent(payload),
        updated_at: new Date(payload.updated_at),
        raw_payload: payload,
      });
      console.log(
        "✅ [Steadfast Webhook] Tracking history created:",
        trackingHistory._id
      );
    } catch (historyError) {
      console.error("❌ [Steadfast Webhook] Tracking history not saved:", {
        notification_type: payload.notification_type,
        error: historyError instanceof Error ? historyError.message : historyError,
      });
    }

    // ---- UPDATE ORDER ----
    console.log(
      "🔄 [Steadfast Webhook] Updating order with final data:",
      JSON.stringify(updateData, null, 2)
    );

    // Guarded on the status we read, so a retried or concurrent event cannot
    // apply twice (Steadfast retries webhooks)
    // The status filter also requires that no newer event landed meanwhile
    const updatedOrder = await OrderModel.findOneAndUpdate(
      {
        _id: order._id,
        order_status: order.order_status,
        ...(updateData.steadfast_last_event_at
          ? {
              $or: [
                { steadfast_last_event_at: { $exists: false } },
                { steadfast_last_event_at: null },
                { steadfast_last_event_at: { $lte: eventAt } },
              ],
            }
          : {}),
      },
      { $set: updateData },
      { new: true }
    );

    if (updatedOrder) {
      console.log("✅ [Steadfast Webhook] Order updated successfully:", {
        order_id: updatedOrder._id,
        new_order_status: updatedOrder.order_status,
        new_steadfast_status: updatedOrder.steadfast_status,
        new_courier_status: updatedOrder.courier_status,
        paid_amount: updatedOrder.paid_amount,
        due_amount: updatedOrder.due_amount,
      });
      if (completed) {
        if (order.customer) {
          await CustomerModel.findByIdAndUpdate(order.customer, {
            $inc: { total_completed_order: 1 },
          });
        }
        await requestExternalOrderFulfillment({
          orderId: updatedOrder._id,
          trigger: "steadfast_webhook",
        });
      }
    } else {
      console.warn(
        "⚠️ [Steadfast Webhook] Order changed while processing; update skipped"
      );
    }

    const processingTime = Date.now() - startTime;
    console.log(
      `⏱️  [Steadfast Webhook] Processing completed in ${processingTime}ms`
    );

    return NextResponse.json(
      {
        status: "success",
        message: "Webhook processed successfully",
        order_id: order._id,
        notification_type: payload.notification_type,
        processing_time_ms: processingTime,
      },
      { status: 200 }
    );
  } catch (error: any) {
    const processingTime = Date.now() - startTime;
    console.error("❌ [Steadfast Webhook] Error occurred:", {
      error_message: error.message,
      error_stack: error.stack,
      processing_time_ms: processingTime,
    });

    // Malformed JSON will never succeed on retry.
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { status: "error", message: "Malformed JSON" },
        { status: 400 }
      );
    }

    // Database unavailable: transient, so ask Steadfast to retry later.
    if (error instanceof DatabaseError || !rawPayload) {
      return NextResponse.json(
        { status: "error", message: "Temporarily unavailable" },
        { status: 503 }
      );
    }

    // A bug in our handling. Keep the payload for replay and answer 200 so
    // Steadfast does not retry it again and again (which pauses the endpoint).
    try {
      await WebhookDeadLetterModel.create({
        provider: "steadfast",
        error_message: error?.message ?? "unknown error",
        payload: rawPayload,
      });
    } catch (saveError) {
      console.error("❌ [Steadfast Webhook] Dead letter not saved:", saveError);
      return NextResponse.json(
        { status: "error", message: "Temporarily unavailable" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { status: "accepted", message: "Recorded for review" },
      { status: 200 }
    );
  }
}

// // GET endpoint for webhook verification
// export async function GET(request: NextRequest) {
//   const { searchParams } = new URL(request.url);
//   const challenge = searchParams.get("challenge");

//   if (challenge) {
//     return new Response(challenge, {
//       status: 200,
//       headers: { "Content-Type": "text/plain" },
//     });
//   }

//   return NextResponse.json({
//     status: "success",
//     message: "Steadfast webhook endpoint is active",
//     timestamp: new Date().toISOString(),
//   });
// }
