import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        sessions: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      });
    }

    // Connect to database
    await connectToDatabase();

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status");

    // Build filter
    const filter: any = {};
    if (status && (status === "open" || status === "closed")) {
      filter.status = status;
    }

    // Calculate skip
    const skip = (page - 1) * limit;

    // Fetch sessions with pagination
    const [sessions, total] = await Promise.all([
      POSSessionModel.find(filter)
        .populate({
          path: "opened_by",
          model: AdminModel,
          select: "name email",
        })
        .populate({
          path: "closed_by",
          model: AdminModel,
          select: "name email",
        })
        .sort({ start_time: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      POSSessionModel.countDocuments(filter),
    ]);

    // Get order counts for each session
    const { OrderModel } = await import(
      "@/features/admin/orders/schema/orderSchema"
    );
    const sessionIds = sessions.map((s) => s._id);
    const orderCounts = await OrderModel.aggregate([
      {
        $match: {
          pos_id: { $in: sessionIds },
          order_type: "pos",
        },
      },
      {
        $group: {
          _id: "$pos_id",
          count: { $sum: 1 },
          totalSales: { $sum: "$grand_total" },
        },
      },
    ]);

    // Create a map of session_id -> order stats
    const orderStatsMap = new Map(
      orderCounts.map((item) => [
        item._id.toString(),
        { orderCount: item.count, totalSales: item.totalSales },
      ])
    );

    // Attach order counts to sessions
    const sessionsWithStats = sessions.map((session) => ({
      ...session,
      order_count: orderStatsMap.get(session._id.toString())?.orderCount || 0,
      total_sales: orderStatsMap.get(session._id.toString())?.totalSales || 0,
    }));

    const pagination = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return createSuccessResponse({
      sessions: sessionsWithStats,
      pagination,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
