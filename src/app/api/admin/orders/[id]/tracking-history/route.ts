import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { sendResponse } from "@/utils/sendResponse";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    const orderId = params.id;

    // Get all tracking history for the order, sorted by most recent first
    const trackingHistory = await TrackingHistoryModel.find({
      order_id: orderId,
    })
      .sort({ webhook_received_at: -1 })
      .select("-raw_payload"); // Exclude raw payload from response for cleaner output

    return NextResponse.json(
      sendResponse(true, "Tracking history retrieved successfully", {
        order_id: orderId,
        tracking_history: trackingHistory,
        total_entries: trackingHistory.length,
      })
    );
  } catch (error: any) {
    console.error("Error retrieving tracking history:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: 500 }
    );
  }
}
