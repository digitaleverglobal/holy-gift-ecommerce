import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";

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

// Map Steadfast status to our order status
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
      // Special case: If current steadfast_status is "pending",
      // then "in_review" means "pending_return", otherwise "in_courier"
      return currentSteadfastStatus === "pending"
        ? "pending_return"
        : "in_courier";
    case "unknown":
      return "in_courier"; // Keep in courier for unknown status
    default:
      return "in_courier";
  }
};

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    // Parse webhook payload
    const payload: SteadfastWebhookPayload = await request.json();

    console.log("Steadfast webhook received:", {
      notification_type: payload.notification_type,
      consignment_id: payload.consignment_id,
      invoice: payload.invoice,
      timestamp: payload.updated_at,
    });

    // Validate required fields
    if (
      !payload.notification_type ||
      !payload.consignment_id ||
      !payload.invoice
    ) {
      console.error("Invalid webhook payload - missing required fields");
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid payload - missing required fields",
        },
        { status: 400 }
      );
    }

    // Find order by Steadfast consignment ID or invoice ID
    const order = await OrderModel.findOne({
      $or: [
        { steadfast_consignment_id: payload.consignment_id },
        { invoice_id: payload.invoice },
      ],
    });

    if (!order) {
      console.error(
        `Order not found for consignment ID: ${payload.consignment_id}, invoice: ${payload.invoice}`
      );
      return NextResponse.json(
        {
          status: "error",
          message: "Order not found for the given consignment ID or invoice",
        },
        { status: 404 }
      );
    }

    console.log(
      `Found order ${order._id} for consignment ${payload.consignment_id}`
    );

    // Handle different notification types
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

    if (payload.notification_type === "delivery_status") {
      const deliveryPayload = payload as SteadfastDeliveryStatusPayload;

      // Update order status based on Steadfast status
      // Pass current steadfast_status for special "in_review" handling
      const newOrderStatus = mapSteadfastStatusToOrderStatus(
        deliveryPayload.status,
        order.steadfast_status
      );

      updateData = {
        ...updateData,
        order_status: newOrderStatus,
        courier_charge_to_me: deliveryPayload.delivery_charge,
        // If delivered, set completion timestamp
        ...(deliveryPayload.status === "delivered" && {
          completed_at: new Date(),
          delivered_at: new Date(),
        }),
        // If cancelled, set cancellation timestamp
        ...(deliveryPayload.status === "cancelled" && {
          cancelled_at: new Date(),
        }),
      };

      // Log special case for in_review status
      if (deliveryPayload.status === "in_review") {
        console.log(
          `Special handling for in_review status: current steadfast_status = ${order.steadfast_status}, new order_status = ${newOrderStatus}`
        );
      }

      console.log(
        `Updating order status from ${order.order_status} to ${newOrderStatus} for delivery status: ${deliveryPayload.status}`
      );
    }

    // Create tracking history entry for detailed tracking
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
      raw_payload: payload, // Store complete payload for debugging
    });

    // Update the order
    await OrderModel.findByIdAndUpdate(order._id, updateData, { new: true });

    console.log(
      `Successfully updated order ${order._id} with Steadfast webhook data`
    );

    // Log the update based on notification type
    if (payload.notification_type === "delivery_status") {
      const deliveryPayload = payload as SteadfastDeliveryStatusPayload;
      console.log(
        `Delivery status update: Order ${order.invoice_id} is now ${deliveryPayload.status}`
      );
      console.log(`Tracking message: ${deliveryPayload.tracking_message}`);
    } else if (payload.notification_type === "tracking_update") {
      const trackingPayload = payload as SteadfastTrackingUpdatePayload;
      console.log(
        `Tracking update for order ${order.invoice_id}: ${trackingPayload.tracking_message}`
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Webhook received and processed successfully",
      order_id: order._id,
      notification_type: payload.notification_type,
    });
  } catch (error: any) {
    console.error("Steadfast webhook processing error:", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Internal server error processing webhook",
      },
      { status: 500 }
    );
  }
}

// GET endpoint for webhook verification (some services require this)
export async function GET(request: NextRequest) {
  // Some webhook services send a GET request to verify the endpoint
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
