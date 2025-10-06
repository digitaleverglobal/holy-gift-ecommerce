import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized access");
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

    // Order source distribution
    const orderSourceStats = await OrderModel.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          order_status: { $nin: ["cancelled"] },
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
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 }, // Sort by count descending
      },
    ]);

    console.log("Order source stats:", orderSourceStats);

    // Transform the data for the response
    const orderSourceDistribution = orderSourceStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {} as Record<string, number>);

    const statsData = {
      orderSourceDistribution,
      totalOrders: orderSourceStats.reduce((sum, stat) => sum + stat.count, 0),
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      },
    };

    return createSuccessResponse(
      statsData,
      200,
      "Order source statistics retrieved successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
