import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { handleApiError } from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized access");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const { searchParams } = new URL(request.url);
      const dateFromParam = searchParams.get("dateFrom");
      const dateToParam = searchParams.get("dateTo");

      const now = new Date();
      const startDate = dateFromParam
        ? new Date(dateFromParam)
        : new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = dateToParam ? new Date(dateToParam) : now;

      return Response.json({
        success: true,
        message: "Order source values fetched successfully",
        data: {
          orderSourceValueDistribution: {},
          totalAmount: 0,
          totalOrders: 0,
          period: {
            start: startDate.toISOString(),
            end: endDate.toISOString(),
          },
        },
      });
    }

    // Connect to database
    await connectToDatabase();

    // Get date parameters from query string
    const { searchParams } = new URL(request.url);
    const dateFromParam = searchParams.get("dateFrom");
    const dateToParam = searchParams.get("dateTo");

    // Get date ranges - use custom dates if provided, otherwise current month
    const now = new Date();
    const startDate = dateFromParam
      ? new Date(dateFromParam)
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = dateToParam ? new Date(dateToParam) : now;

    // Order source value distribution (amounts by source)
    const orderSourceValueStats = await OrderModel.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          order_status: "completed", // Only completed orders for revenue
        },
      },
      {
        $lookup: {
          from: "ordersources", // Collection name for OrderSource
          localField: "order_source",
          foreignField: "_id",
          as: "orderSourceInfo",
        },
      },
      {
        $group: {
          _id: {
            $ifNull: [
              { $arrayElemAt: ["$orderSourceInfo.name", 0] },
              "Unknown Source",
            ],
          },
          totalAmount: { $sum: "$grand_total" },
          orderCount: { $sum: 1 },
        },
      },
      {
        $sort: { totalAmount: -1 }, // Sort by amount descending
      },
    ]);

    // Transform the data for the response
    const orderSourceValueDistribution = orderSourceValueStats.reduce(
      (acc, stat) => {
        acc[stat._id] = {
          amount: stat.totalAmount,
          orderCount: stat.orderCount,
        };
        return acc;
      },
      {} as Record<string, { amount: number; orderCount: number }>
    );

    const statsData = {
      orderSourceValueDistribution,
      totalAmount: orderSourceValueStats.reduce(
        (sum, stat) => sum + stat.totalAmount,
        0
      ),
      totalOrders: orderSourceValueStats.reduce(
        (sum, stat) => sum + stat.orderCount,
        0
      ),
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      },
    };

    return Response.json({
      success: true,
      message: "Order source values fetched successfully",
      data: statsData,
    });
  } catch (error) {
    console.error("Order source values API error:", error);
    return handleApiError(error);
  }
}
