import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { reduceStockForOrder } from "@/lib/services/stockService";
import { timingSafeEqual } from "node:crypto";
import { requestExternalOrderFulfillment } from "@/integrations/fulfillment/requestFulfillment";

// Steadfast webhook payload types
interface SteadfastDeliveryStatusPayload {
  notification_type: "delivery_status";
  consignment_id: number;
  invoice: string;
  cod_amount: number;
  status:
    | "pending"
    | "delivered"
    | "partial_delivered"
    | "cancelled"
    | "unknown"
    | "in_review"
    | "returned"
    | "partial_returned"
    | "damaged"
    | "hold"
    | "in_transit"
    | "rejected"; // Customer refused to accept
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

type SteadfastWebhookPayload =
  | SteadfastDeliveryStatusPayload
  | SteadfastTrackingUpdatePayload;

function validWebhookAuthorization(request: NextRequest) {
  const configured = process.env.STEADFAST_WEBHOOK_BEARER_TOKEN?.trim();
  const received = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  if (!configured || !received) return false;
  const expectedBuffer = Buffer.from(configured, "utf8");
  const receivedBuffer = Buffer.from(received, "utf8");
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

// Map Steadfast status to order status
const mapSteadfastStatusToOrderStatus = (
  steadfastStatus: string,
  currentSteadfastStatus?: string
): string => {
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
      return "damaged"; // or could map to "returned" based on business logic
    case "hold":
      return "in_courier"; // Hold means still in courier, not delivered yet
    case "in_transit":
      return "in_courier";
    case "rejected":
      return "returned"; // Customer rejected the package
    case "in_review":
      return currentSteadfastStatus === "pending"
        ? "pending_return"
        : "in_courier";
    case "unknown":
      return "in_courier";
    default:
      console.warn(`⚠️ [Webhook] Unknown Steadfast status: "${steadfastStatus}", mapping to "in_courier"`);
      return "in_courier";
  }
};

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  console.log("🚀 [Steadfast Webhook] Starting webhook processing...");

  if (!process.env.STEADFAST_WEBHOOK_BEARER_TOKEN?.trim()) {
    return NextResponse.json(
      { status: "error", message: "Webhook authentication is not configured" },
      { status: 503 },
    );
  }
  if (!validWebhookAuthorization(request)) {
    return NextResponse.json(
      { status: "error", message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    await connectToDatabase();
    console.log("✅ [Steadfast Webhook] Database connected");

    const payload: SteadfastWebhookPayload = await request.json();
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

    // Find order
    const order = await OrderModel.findOne({
      steadfast_consignment_id: payload.consignment_id,
      invoice_id: payload.invoice,
    });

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

    console.log(
      "📝 [Steadfast Webhook] Initial update data:",
      JSON.stringify(updateData, null, 2)
    );

    // COD Change tracking
    // - If status is "in_review": cod_change = false (order is being reviewed, no COD change yet)
    // - For all other statuses: cod_change = true (COD amount is finalized/changed)
    if (payload.notification_type === "delivery_status") {
      const deliveryStatus = (payload as SteadfastDeliveryStatusPayload).status;
      console.log(
        "💰 [Steadfast Webhook] COD tracking - Delivery status:",
        deliveryStatus
      );

      if (deliveryStatus === "in_review") {
        // updateData.cod_change = false;
        // updateData.cod_changed_at = new Date();
        console.log(
          "⏸️  [Steadfast Webhook] Skipping COD change for in_review status"
        );
      } else {
        // For all other statuses (pending, delivered, cancelled, hold, unknown, etc.)
        updateData.cod_change = true;
        updateData.cod_changed_at = new Date();
        console.log(
          "✅ [Steadfast Webhook] COD change marked as true for status:",
          deliveryStatus
        );
      }
    }

    // ---- DELIVERY STATUS HANDLER ----
    if (payload.notification_type === "delivery_status") {
      console.log(
        "🚚 [Steadfast Webhook] Processing delivery_status notification"
      );

      const deliveryPayload = payload as SteadfastDeliveryStatusPayload;
      deliveryPayload.status =
        deliveryPayload.status.toLowerCase() as SteadfastDeliveryStatusPayload["status"];
      let newOrderStatus = mapSteadfastStatusToOrderStatus(
        deliveryPayload.status,
        order.steadfast_status
      );

      console.log("🔄 [Steadfast Webhook] Status mapping:", {
        steadfast_status: deliveryPayload.status,
        mapped_order_status: newOrderStatus,
        current_order_status: order.order_status,
      });

      // Auto-complete logic
      if (
        deliveryPayload.status === "delivered" &&
        order.order_status === "in_courier"
      ) {
        console.log(
          "✨ [Steadfast Webhook] Auto-complete triggered - Order delivered!"
        );
        newOrderStatus = "completed";

        // Handle due clearance
        const originalPaidAmount = order.paid_amount ?? 0;
        const originalDueAmount = order.due_amount ?? 0;

        if (order.due_amount! > 0) {
          order.paid_amount = (order.paid_amount ?? 0) + order.due_amount!;
          order.due_amount = 0;
          console.log("💳 [Steadfast Webhook] Due clearance:", {
            original_paid: originalPaidAmount,
            original_due: originalDueAmount,
            new_paid: order.paid_amount,
            new_due: order.due_amount,
          });
        }

        updateData = {
          ...updateData,
          order_status: newOrderStatus,
          completed_at: new Date(),
          delivered_at: new Date(),
          paid_amount: order.paid_amount,
          due_amount: order.due_amount,
        };

        console.log(
          "📦 [Steadfast Webhook] Auto-complete update data:",
          JSON.stringify(updateData, null, 2)
        );

        // Increment customer's total_completed_order
        if (order.customer) {
          console.log(
            "👤 [Steadfast Webhook] Incrementing customer completed orders:",
            order.customer
          );
          await CustomerModel.findByIdAndUpdate(order.customer, {
            $inc: { total_completed_order: 1 },
          });
          console.log(
            "✅ [Steadfast Webhook] Customer completed orders incremented"
          );
        }
      } else if (
        // Handle returned/partially_returned/damaged statuses
        // These should NOT increment completed_orders
        deliveryPayload.status === "returned" ||
        deliveryPayload.status === "partial_returned" ||
        deliveryPayload.status === "damaged" ||
        deliveryPayload.status === "rejected"
      ) {
        console.log(
          `🔄 [Steadfast Webhook] Order ${deliveryPayload.status} - not completing order`
        );

        // For returned/partially_returned/damaged orders:
        // - Do NOT mark as completed
        // - Do NOT clear due amount (COD needs to be recovered)
        // - Do NOT increment customer's completed_orders
        // - Set appropriate timestamps

        updateData = {
          ...updateData,
          order_status: newOrderStatus,
          courier_charge_to_me: deliveryPayload.delivery_charge,
          ...(deliveryPayload.status === "returned" && {
            returned_at: new Date(),
          }),
          ...(deliveryPayload.status === "partial_returned" && {
            partially_returned_at: new Date(),
          }),
          ...(deliveryPayload.status === "damaged" && {
            damaged_at: new Date(),
          }),
        };

        console.log(
          "📦 [Steadfast Webhook] Return/Damaged update data:",
          JSON.stringify(updateData, null, 2)
        );
      } else if (deliveryPayload.status === "in_review") {
        // Special handling for in_review (return initiated)
        console.log(
          "🔄 [Steadfast Webhook] Order in_review - return initiated"
        );
        updateData = {
          ...updateData,
          order_status: newOrderStatus,
          courier_charge_to_me: deliveryPayload.delivery_charge,
          pending_return_initiated_at: new Date(),
        };
      } else {
        // Normal update for other statuses (pending, cancelled, hold, unknown, etc.)
        console.log(
          "📝 [Steadfast Webhook] Normal status update (not auto-complete)"
        );

        updateData = {
          ...updateData,
          order_status: newOrderStatus,
          courier_charge_to_me: deliveryPayload.delivery_charge,
          ...(deliveryPayload.status === "delivered" && {
            delivered_at: new Date(),
          }),
          ...(deliveryPayload.status === "cancelled" && {
            cancelled_at: new Date(),
          }),
        };

        console.log(
          "📝 [Steadfast Webhook] Normal update data:",
          JSON.stringify(updateData, null, 2)
        );
      }
    } else {
      console.log(
        "📍 [Steadfast Webhook] Processing tracking_update notification"
      );
    }

    // ---- TRACKING HISTORY ----
    console.log("📜 [Steadfast Webhook] Creating tracking history record");

    const trackingHistory = await TrackingHistoryModel.create({
      order_id: order._id,
      consignment_id: payload.consignment_id,
      notification_type: payload.notification_type,
      status:
        payload.notification_type === "delivery_status"
          ? (payload as SteadfastDeliveryStatusPayload).status
          : undefined,
      tracking_message:
        payload.notification_type === "delivery_status"
          ? (payload as SteadfastDeliveryStatusPayload).tracking_message
          : (payload as SteadfastTrackingUpdatePayload).tracking_message,
      updated_at: new Date(payload.updated_at),
      raw_payload: payload,
    });

    console.log(
      "✅ [Steadfast Webhook] Tracking history created:",
      trackingHistory._id
    );

    // ---- UPDATE ORDER ----
    console.log(
      "🔄 [Steadfast Webhook] Updating order with final data:",
      JSON.stringify(updateData, null, 2)
    );

    const updatedOrder = await OrderModel.findByIdAndUpdate(
      order._id,
      updateData,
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
      if (
        payload.notification_type === "delivery_status" &&
        (payload as SteadfastDeliveryStatusPayload).status === "delivered"
      ) {
        await requestExternalOrderFulfillment({
          orderId: updatedOrder._id,
          trigger: "steadfast_webhook",
        });
      }
    } else {
      console.warn("⚠️ [Steadfast Webhook] Order update returned null");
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

    return NextResponse.json(
      {
        status: "error",
        message: "Internal server error",
        error: error.message,
      },
      { status: 500 }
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
