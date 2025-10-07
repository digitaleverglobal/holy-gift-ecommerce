import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { handleApiError } from "@/lib/errors/error-handler";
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

    // Get date ranges - use custom dates if provided, otherwise get all data
    const now = new Date();
    let matchStage: any = {
      order_status: "completed", // Only completed orders
      assigned_to: { $ne: null }, // Only orders that are assigned to employees
    };

    // Only add date filter if dates are provided
    if (dateFromParam || dateToParam) {
      const startDate = dateFromParam
        ? new Date(dateFromParam)
        : new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = dateToParam ? new Date(dateToParam) : now;

      matchStage.createdAt = { $gte: startDate, $lte: endDate };
    } else {
      console.log("No date filter - getting all completed assigned orders");
    }

    // Top employees aggregation based on completed orders
    const topEmployees = await OrderModel.aggregate([
      {
        $match: matchStage,
      },
      {
        $lookup: {
          from: "admins", // Collection name for Admins
          localField: "assigned_to",
          foreignField: "_id",
          as: "employeeInfo",
        },
      },
      {
        $unwind: {
          path: "$employeeInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: "$assigned_to",
          employeeName: { $first: "$employeeInfo.name" },
          employeeEmail: { $first: "$employeeInfo.email" },
          employeeRole: { $first: "$employeeInfo.role" },
          totalOrders: { $sum: 1 },
          totalAmount: { $sum: "$grand_total" },
          avgOrderValue: { $avg: "$grand_total" },
          firstOrderDate: { $min: "$createdAt" },
          lastOrderDate: { $max: "$createdAt" },
        },
      },
      {
        $match: {
          _id: { $ne: null }, // Exclude orders without employee info
        },
      },
      {
        $sort: { totalAmount: -1 }, // Sort by total amount descending
      },
      {
        $limit: 10, // Top 10 employees
      },
      {
        $project: {
          employeeId: "$_id",
          employeeName: { $ifNull: ["$employeeName", "Unknown Employee"] },
          employeeEmail: { $ifNull: ["$employeeEmail", ""] },
          employeeRole: { $ifNull: ["$employeeRole", ""] },
          totalOrders: 1,
          totalAmount: 1,
          avgOrderValue: { $round: ["$avgOrderValue", 2] },
          firstOrderDate: 1,
          lastOrderDate: 1,
          _id: 0,
        },
      },
    ]);

    // Calculate totals
    const totalEmployees = topEmployees.length;
    const totalRevenue = topEmployees.reduce(
      (sum, employee) => sum + employee.totalAmount,
      0
    );
    const totalOrders = topEmployees.reduce(
      (sum, employee) => sum + employee.totalOrders,
      0
    );

    // Set period dates for response
    const startDate = dateFromParam
      ? new Date(dateFromParam)
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = dateToParam ? new Date(dateToParam) : now;

    const statsData = {
      employees: topEmployees,
      totalEmployees,
      totalRevenue,
      totalOrders,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      },
    };

    return Response.json({
      success: true,
      message: "Top employees fetched successfully",
      data: statsData,
    });
  } catch (error) {
    console.error("Top employees API error:", error);
    return handleApiError(error);
  }
}
