import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { reduceStockForOrder } from "@/lib/services/stockService";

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
    | "in_review";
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
      return "delivered"; // Consider partial delivery as delivered
    case "cancelled":
      return "cancelled";
    case "in_review":
      return currentSteadfastStatus === "pending"
        ? "pending_return"
        : "in_courier";
    case "unknown":
      return "in_courier";
    default:
      return "in_courier";
  }
};

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const payload: SteadfastWebhookPayload = await request.json();

    // Validate payload
    if (
      !payload.notification_type ||
      !payload.consignment_id ||
      !payload.invoice
    ) {
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid payload - missing required fields",
        },
        { status: 400 }
      );
    }

    // Find order
    const order = await OrderModel.findOne({
      $or: [
        { steadfast_consignment_id: payload.consignment_id },
        { invoice_id: payload.invoice },
      ],
    });

    if (!order) {
      return NextResponse.json(
        {
          status: "error",
          message: "Order not found for the given consignment ID or invoice",
        },
        { status: 404 }
      );
    }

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

    // COD Change tracking
    // - If status is "in_review": cod_change = false (order is being reviewed, no COD change yet)
    // - For all other statuses: cod_change = true (COD amount is finalized/changed)
    if (payload.notification_type === "delivery_status") {
      const deliveryStatus = (payload as SteadfastDeliveryStatusPayload).status;
      console.log("Payload: ", payload);
      if (deliveryStatus === "in_review") {
        // updateData.cod_change = false;
        // updateData.cod_changed_at = new Date();
        console.log(`Skipping cod change: `);
      } else {
        // For all other statuses (pending, delivered, cancelled, hold, unknown, etc.)
        updateData.cod_change = true;
        updateData.cod_changed_at = new Date();
      }
    }

    // ---- DELIVERY STATUS HANDLER ----
    if (payload.notification_type === "delivery_status") {
      const deliveryPayload = payload as SteadfastDeliveryStatusPayload;
      let newOrderStatus = mapSteadfastStatusToOrderStatus(
        deliveryPayload.status,
        order.steadfast_status
      );

      // Auto-complete logic
      if (
        deliveryPayload.status === "delivered" &&
        order.order_status === "in_courier"
      ) {
        newOrderStatus = "completed";

        // Handle due clearance
        if (order.due_amount! > 0) {
          order.paid_amount = (order.paid_amount ?? 0) + order.due_amount!;
          order.due_amount = 0;
        }

        updateData = {
          ...updateData,
          order_status: newOrderStatus,
          completed_at: new Date(),
          delivered_at: new Date(),
          paid_amount: order.paid_amount,
          due_amount: order.due_amount,
        };

        // Increment customer's total_completed_order
        if (order.customer) {
          await CustomerModel.findByIdAndUpdate(order.customer, {
            $inc: { total_completed_order: 1 },
          });
        }

        // Update stock for all order items
        // const stockResult = await reduceStockForOrder(order._id);

        // if (stockResult.success) {
        //   console.log(
        //     `Stock updated for ${stockResult.itemsUpdated} items in order ${order._id}`
        //   );
        // } else {
        //   console.error(
        //     `Error updating stock for order ${order._id}:`,
        //     stockResult.errors
        //   );
        //   // Don't fail the entire webhook if stock update fails
        //   // The order status will still be updated
        // }

        console.log(
          `Order ${order._id} auto-completed. Paid now: ${order.paid_amount}`
        );
      } else {
        // Normal update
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
      }
    }

    // ---- TRACKING HISTORY ----
    await TrackingHistoryModel.create({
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

    // ---- UPDATE ORDER ----
    await OrderModel.findByIdAndUpdate(order._id, updateData, { new: true });

    return NextResponse.json({
      status: "success",
      message: "Webhook processed successfully",
      order_id: order._id,
      notification_type: payload.notification_type,
    });
  } catch (error: any) {
    console.error("Steadfast webhook error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET endpoint for webhook verification
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const challenge = searchParams.get("challenge");

  if (challenge) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({
    status: "success",
    message: "Steadfast webhook endpoint is active",
    timestamp: new Date().toISOString(),
  });
}
