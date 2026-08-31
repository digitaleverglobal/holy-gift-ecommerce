import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { AdminModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import mongoose from "mongoose";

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

      return createSuccessResponse(
        {
          orderSourceDistribution: {},
          totalOrders: 0,
          period: {
            start: startDate.toISOString(),
            end: endDate.toISOString(),
          },
        },
        200,
        "Order source statistics retrieved successfully"
      );
    }

    // Connect to database
    await connectToDatabase();

    // 🔹 ROLE-BASED ACCESS CONTROL
    // Check if user is super_admin or master_admin to determine access level
    const isSuperAdmin = session.user.role === "superadmin" || session.user.role === "masteradmin";
    let assignedToFilter: any = null;

    if (!isSuperAdmin) {
      // Check if the user has permission to see all orders
      const user = await AdminModel.findOne({ email: session.user.email })
        .populate({
          path: "admin_role",
          populate: { path: "permissions", model: "Permission" },
        })
        .exec();

      const hasPermission = (user as any)?.admin_role?.permissions?.find(
        (p: any) => p.permission_code === PERMISSIONS.ORDER.EVERYONE_ALL
      );

      if (!hasPermission) {
        // Only show orders assigned to this user
        assignedToFilter = new mongoose.Types.ObjectId(session.user._id);
      }
    }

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

    // Build match conditions with role-based filter
    const matchConditions: any = {
      createdAt: { $gte: startDate, $lte: endDate },
    };
    if (assignedToFilter) {
      matchConditions.assigned_to = assignedToFilter;
    }

    // Order source distribution
    const orderSourceStats = await OrderModel.aggregate([
      {
        $match: matchConditions,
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
