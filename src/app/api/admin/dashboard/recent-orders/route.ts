import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(req: NextRequest) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const { searchParams } = new URL(req.url);
      const limit = parseInt(searchParams.get("limit") || "5");

      return NextResponse.json({
        success: true,
        data: {
          orders: [],
          total: 0,
        },
      });
    }

    await connectToDatabase();

    // Get query parameters
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "5");

    // Fetch recent orders with customer information
    const recentOrders = await OrderModel.find({})
      .populate("customer", "name phone email")
      .sort({ createdAt: -1 })
      .limit(limit)
      .select("_id order_id customer grand_total order_status createdAt")
      .lean();

    // Transform the data for frontend
    const formattedOrders = recentOrders.map((order: any) => ({
      id: order._id.toString(),
      orderId: `#${order._id.toString().slice(-6).toUpperCase()}`,
      customerName: order.customer?.name || "Unknown Customer",
      customerPhone: order.customer?.phone || "",
      customerEmail: order.customer?.email || "",
      totalAmount: order.grand_total,
      status: order.order_status,
      createdAt: order.createdAt,
    }));

    const response = {
      success: true,
      data: {
        orders: formattedOrders,
        total: formattedOrders.length,
      },
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("Recent orders API error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
