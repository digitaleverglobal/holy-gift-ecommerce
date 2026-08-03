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
        message: "Top customers fetched successfully",
        data: {
          customers: [],
          totalCustomers: 0,
          totalRevenue: 0,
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

    // Get date ranges - use custom dates if provided, otherwise get all data
    const now = new Date();
    let matchStage: any = {
      order_status: {
        $in: ["completed", "delivered", "hand_delivery_completed"],
      }, // Include all completed order types
    };

    // Only add date filter if dates are provided
    if (dateFromParam || dateToParam) {
      const startDate = dateFromParam
        ? new Date(dateFromParam)
        : new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = dateToParam ? new Date(dateToParam) : now;

      matchStage.createdAt = { $gte: startDate, $lte: endDate };
    }

    console.log("👥 Top Customers Query:", {
      matchStage,
      statuses: ["completed", "delivered", "hand_delivery_completed"],
    });

    // Now try with customer lookup
    const topCustomers = await OrderModel.aggregate([
      {
        $match: matchStage,
      },
      {
        $lookup: {
          from: "customers", // Collection name for Customer
          localField: "customer",
          foreignField: "_id",
          as: "customerInfo",
        },
      },
      {
        $addFields: {
          hasCustomerInfo: { $gt: [{ $size: "$customerInfo" }, 0] },
        },
      },
      {
        $unwind: {
          path: "$customerInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: "$customer",
          customerName: { $first: "$customerInfo.name" },
          customerEmail: { $first: "$customerInfo.email" },
          customerPhone: { $first: "$customerInfo.phone" },
          totalOrders: { $sum: 1 },
          totalAmount: { $sum: "$grand_total" },
          avgOrderValue: { $avg: "$grand_total" },
          firstOrderDate: { $min: "$createdAt" },
          lastOrderDate: { $max: "$createdAt" },
          hasValidCustomer: { $first: "$hasCustomerInfo" },
        },
      },
      {
        $match: {
          _id: { $ne: null }, // Exclude orders without customer info
        },
      },
      {
        $sort: { totalAmount: -1 }, // Sort by total amount descending
      },
      {
        $limit: 10, // Top 10 customers
      },
      {
        $project: {
          customerId: "$_id",
          customerName: { $ifNull: ["$customerName", "Unknown Customer"] },
          customerEmail: { $ifNull: ["$customerEmail", ""] },
          customerPhone: { $ifNull: ["$customerPhone", ""] },
          totalOrders: 1,
          totalAmount: 1,
          avgOrderValue: { $round: ["$avgOrderValue", 2] },
          firstOrderDate: 1,
          lastOrderDate: 1,
          hasValidCustomer: 1,
          _id: 0,
        },
      },
    ]);

    console.log("👥 Top Customers Result:", {
      count: topCustomers.length,
      customers: topCustomers.map((c) => ({
        name: c.customerName,
        orders: c.totalOrders,
        amount: c.totalAmount,
      })),
    });

    // Calculate totals
    const totalCustomers = topCustomers.length;
    const totalRevenue = topCustomers.reduce(
      (sum, customer) => sum + customer.totalAmount,
      0
    );
    const totalOrders = topCustomers.reduce(
      (sum, customer) => sum + customer.totalOrders,
      0
    );

    // Set period dates for response
    const startDate = dateFromParam
      ? new Date(dateFromParam)
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = dateToParam ? new Date(dateToParam) : now;

    const statsData = {
      customers: topCustomers,
      totalCustomers,
      totalRevenue,
      totalOrders,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      },
    };

    return Response.json({
      success: true,
      message: "Top customers fetched successfully",
      data: statsData,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
