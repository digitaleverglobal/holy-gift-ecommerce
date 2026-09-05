import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { AdminModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: Request) {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized access");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const emptyStatsData = {
        // Order metrics
        totalOrders: {
          current: 0,
          previous: 0,
          completed: 0,
          trend: 0,
        },
        // Total sales metrics
        totalSales: {
          current: 0,
          previous: 0,
          trend: 0,
        },
        // Revenue metrics (completed orders only)
        totalRevenue: {
          current: 0,
          previous: 0,
          trend: 0,
        },
        // Customer metrics
        totalCustomers: {
          current: 0,
          description: "Active customers",
        },
        // Average order value
        averageOrderValue: {
          current: 0,
          previous: 0,
          trend: 0,
        },
        // Conversion rate
        conversionRate: {
          current: 0,
          description: "Unique customers per orders",
        },
        // Courier orders
        courierOrders: {
          current: 0,
          description: "Orders in courier",
        },
        // Return rate
        returnRate: {
          current: 0,
          previous: 0,
          trend: 0,
        },
        // Additional insights
        paymentBreakdown: {},
        statusDistribution: {},
        // Top 10 districts distribution
        districtDistribution: [],
        // Period information
        period: {
          current: {
            start: new Date(0).toISOString(),
            end: new Date().toISOString(),
          },
          previous: {
            start: new Date(0).toISOString(),
            end: new Date().toISOString(),
          },
        },
      };
      return createSuccessResponse(
        emptyStatsData,
        200,
        "Dashboard statistics retrieved successfully"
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

    // Parse URL parameters for date filtering
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    // Get date ranges for current and previous periods
    const now = new Date();
    let currentPeriodStart: Date;
    let currentPeriodEnd: Date;
    let previousPeriodStart: Date;
    let previousPeriodEnd: Date;

    if (dateFrom && dateTo) {
      // Use custom date range
      currentPeriodStart = new Date(dateFrom);
      currentPeriodEnd = new Date(dateTo);

      // Calculate previous period of same duration
      const duration =
        currentPeriodEnd.getTime() - currentPeriodStart.getTime();
      previousPeriodEnd = new Date(currentPeriodStart.getTime() - 1);
      previousPeriodStart = new Date(previousPeriodEnd.getTime() - duration);
    } else {
      // Default to all-time data vs previous equivalent period
      currentPeriodEnd = now;
      currentPeriodStart = new Date(0); // Start from epoch (all-time)

      // For comparison, use last 30 days vs previous 30 days
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      previousPeriodEnd = new Date(thirtyDaysAgo.getTime() - 1);
      previousPeriodStart = new Date(
        previousPeriodEnd.getTime() - 30 * 24 * 60 * 60 * 1000
      );
    }

    // Helper function to build match conditions with role-based filter
    const buildMatchCondition = (extraConditions: any = {}) => {
      const conditions: any = { ...extraConditions };
      if (assignedToFilter) {
        conditions.assigned_to = assignedToFilter;
      }
      return conditions;
    };

    // Parallel aggregation queries for better performance
    const [
      currentMonthStats,
      lastMonthStats,
      currentMonthOrderStats,
      lastMonthOrderStats,
      currentSalesStats,
      lastSalesStats,
      totalCustomers,
      courierStats,
      returnStats,
      recentOrders,
    ] = await Promise.all([
      // Current period revenue statistics (only completed orders)
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
            order_status: "completed",
          }),
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$grand_total" },
            completedOrders: { $sum: 1 },
            totalPaidAmount: { $sum: "$paid_amount" },
            averageOrderValue: { $avg: "$grand_total" },
          },
        },
      ]),

      // Previous period revenue statistics (only completed orders)
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: previousPeriodStart, $lte: previousPeriodEnd },
            order_status: "completed",
          }),
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$grand_total" },
            completedOrders: { $sum: 1 },
            totalPaidAmount: { $sum: "$paid_amount" },
            averageOrderValue: { $avg: "$grand_total" },
          },
        },
      ]),

      // Current period total orders (all orders including cancelled)
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
          }),
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Previous period total orders (all orders including cancelled)
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: previousPeriodStart, $lte: previousPeriodEnd },
          }),
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Current period total sales (all non-cancelled orders)
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
            order_status: { $nin: ["cancelled"] },
          }),
        },
        {
          $group: {
            _id: null,
            totalSales: { $sum: "$grand_total" },
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Previous period total sales (all non-cancelled orders)
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: previousPeriodStart, $lte: previousPeriodEnd },
            order_status: { $nin: ["cancelled"] },
          }),
        },
        {
          $group: {
            _id: null,
            totalSales: { $sum: "$grand_total" },
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Total customers count
      CustomerModel.countDocuments({ status: "active" }),

      // Courier orders statistics
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
            order_status: "in_courier",
          }),
        },
        {
          $group: {
            _id: null,
            courierOrders: { $sum: 1 },
          },
        },
      ]),

      // Return statistics
      OrderModel.aggregate([
        {
          $match: buildMatchCondition({
            createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
            order_status: {
              $in: ["returned", "partially_returned", "pending_return"],
            },
          }),
        },
        {
          $group: {
            _id: null,
            totalReturns: { $sum: 1 },
          },
        },
      ]),

      // Recent orders for conversion calculation
      OrderModel.find(
        buildMatchCondition({
          createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
        })
      )
        .select("customer order_status createdAt")
        .lean(),
    ]);

    // Process results
    const currentRevenueStats = currentMonthStats[0] || {
      totalRevenue: 0,
      completedOrders: 0,
      totalPaidAmount: 0,
      averageOrderValue: 0,
    };

    const lastRevenueStats = lastMonthStats[0] || {
      totalRevenue: 0,
      completedOrders: 0,
      totalPaidAmount: 0,
      averageOrderValue: 0,
    };

    const currentOrderStats = currentMonthOrderStats[0] || { totalOrders: 0 };
    const lastOrderStats = lastMonthOrderStats[0] || { totalOrders: 0 };

    const currentSalesData = currentSalesStats[0] || {
      totalSales: 0,
      totalOrders: 0,
    };
    const lastSalesData = lastSalesStats[0] || {
      totalSales: 0,
      totalOrders: 0,
    };

    const courier = courierStats[0] || { courierOrders: 0 };
    const returns = returnStats[0] || { totalReturns: 0 };

    // Calculate trends (percentage change from last month)
    const calculateTrend = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      const trend = ((current - previous) / previous) * 100;
      return Math.round(trend * 100) / 100; // Round to 2 decimal places
    };

    // Calculate conversion rate (unique customers vs total orders)
    const uniqueCustomers = new Set(
      recentOrders
        .map((order) => order.customer?.toString())
        .filter((customerId): customerId is string => Boolean(customerId)),
    ).size;
    const conversionRate =
      currentOrderStats.totalOrders > 0
        ? Math.round(
            (uniqueCustomers / currentOrderStats.totalOrders) * 100 * 100
          ) / 100
        : 0;

    // Calculate return rate
    const returnRate =
      currentOrderStats.totalOrders > 0
        ? Math.round(
            (returns.totalReturns / currentOrderStats.totalOrders) * 100 * 100
          ) / 100
        : 0;

    // Payment status aggregation for current period
    const paymentStats = await OrderModel.aggregate([
      {
        $match: buildMatchCondition({
          createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
          order_status: { $nin: ["cancelled"] },
        }),
      },
      {
        $group: {
          _id: "$payment_status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$grand_total" },
        },
      },
    ]);

    // Order status distribution
    const statusStats = await OrderModel.aggregate([
      {
        $match: buildMatchCondition({
          createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
        }),
      },
      {
        $group: {
          _id: "$order_status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Top 10 districts by order count
    const districtStats = await OrderModel.aggregate([
      {
        $match: buildMatchCondition({
          createdAt: { $gte: currentPeriodStart, $lte: currentPeriodEnd },
          district: { $exists: true, $nin: [null, ""] }, // Exclude null/empty districts
        }),
      },
      {
        $group: {
          _id: "$district",
          count: { $sum: 1 },
          totalAmount: { $sum: "$grand_total" },
        },
      },
      {
        $sort: { count: -1 }, // Sort by count descending
      },
      {
        $limit: 10, // Top 10 districts
      },
    ]);

    // Format response data
    const statsData = {
      // Order metrics
      totalOrders: {
        current: currentOrderStats.totalOrders,
        previous: lastOrderStats.totalOrders,
        completed: currentRevenueStats.completedOrders || 0,
        trend: calculateTrend(
          currentOrderStats.totalOrders,
          lastOrderStats.totalOrders
        ),
      },

      // Total sales metrics
      totalSales: {
        current: currentSalesData.totalSales,
        previous: lastSalesData.totalSales,
        trend: calculateTrend(
          currentSalesData.totalSales,
          lastSalesData.totalSales
        ),
      },

      // Revenue metrics (completed orders only)
      totalRevenue: {
        current: currentRevenueStats.totalRevenue,
        previous: lastRevenueStats.totalRevenue,
        trend: calculateTrend(
          currentRevenueStats.totalRevenue,
          lastRevenueStats.totalRevenue
        ),
      },

      // Customer metrics
      totalCustomers: {
        current: totalCustomers,
        description: "Active customers",
      },

      // Average order value
      averageOrderValue: {
        current: Math.round(currentRevenueStats.averageOrderValue * 100) / 100,
        previous: Math.round(lastRevenueStats.averageOrderValue * 100) / 100,
        trend: calculateTrend(
          currentRevenueStats.averageOrderValue,
          lastRevenueStats.averageOrderValue
        ),
      },

      // Conversion rate
      conversionRate: {
        current: conversionRate,
        description: "Unique customers per orders",
      },

      // Courier orders
      courierOrders: {
        current: courier.courierOrders,
        description: "Orders in courier",
      },

      // Return rate
      returnRate: {
        current: Math.round(returnRate * 100) / 100, // Round to 2 decimal places
        previous:
          lastOrderStats.totalOrders > 0
            ? Math.round(
                (returns.totalReturns / lastOrderStats.totalOrders) * 100 * 100
              ) / 100
            : 0,
        trend: calculateTrend(
          returnRate,
          lastOrderStats.totalOrders > 0
            ? (returns.totalReturns / lastOrderStats.totalOrders) * 100
            : 0
        ),
      },

      // Additional insights
      paymentBreakdown: paymentStats.reduce((acc, stat) => {
        acc[stat._id] = {
          count: stat.count,
          totalAmount: stat.totalAmount,
        };
        return acc;
      }, {} as Record<string, any>),

      statusDistribution: statusStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {} as Record<string, number>),

      // Top 10 districts distribution
      districtDistribution: districtStats.map((stat) => ({
        district: stat._id,
        count: stat.count,
        totalAmount: stat.totalAmount,
      })),

      // Period information
      period: {
        current: {
          start: currentPeriodStart.toISOString(),
          end: currentPeriodEnd.toISOString(),
        },
        previous: {
          start: previousPeriodStart.toISOString(),
          end: previousPeriodEnd.toISOString(),
        },
      },
    };

    return createSuccessResponse(
      statsData,
      200,
      "Dashboard statistics retrieved successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
