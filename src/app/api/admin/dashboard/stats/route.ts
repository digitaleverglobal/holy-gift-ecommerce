import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET() {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized access");
    }

    // Connect to database
    await connectToDatabase();

    // Get date ranges for current and previous periods
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Parallel aggregation queries for better performance
    const [
      currentMonthStats,
      lastMonthStats,
      currentMonthOrderStats,
      lastMonthOrderStats,
      totalCustomers,
      courierStats,
      returnStats,
      recentOrders,
    ] = await Promise.all([
      // Current month revenue statistics (only completed orders)
      OrderModel.aggregate([
        {
          $match: {
            createdAt: { $gte: currentMonthStart },
            order_status: "completed",
          },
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

      // Last month revenue statistics (only completed orders)
      OrderModel.aggregate([
        {
          $match: {
            createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd },
            order_status: "completed",
          },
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

      // Current month total orders (all non-cancelled orders)
      OrderModel.aggregate([
        {
          $match: {
            createdAt: { $gte: currentMonthStart },
            order_status: { $nin: ["cancelled"] },
          },
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Last month total orders (all non-cancelled orders)
      OrderModel.aggregate([
        {
          $match: {
            createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd },
            order_status: { $nin: ["cancelled"] },
          },
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Total customers count
      CustomerModel.countDocuments({ status: "active" }),

      // Courier orders statistics
      OrderModel.aggregate([
        {
          $match: {
            createdAt: { $gte: currentMonthStart },
            order_status: "in_courier",
          },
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
          $match: {
            createdAt: { $gte: currentMonthStart },
            order_status: {
              $in: ["returned", "partially_returned", "pending_return"],
            },
          },
        },
        {
          $group: {
            _id: null,
            totalReturns: { $sum: 1 },
          },
        },
      ]),

      // Recent orders for conversion calculation
      OrderModel.find({
        createdAt: { $gte: currentMonthStart },
      })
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
      recentOrders.map((order) => order.customer.toString())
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

    // Payment status aggregation for current month
    const paymentStats = await OrderModel.aggregate([
      {
        $match: {
          createdAt: { $gte: currentMonthStart },
          order_status: { $nin: ["cancelled"] },
        },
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
        $match: {
          createdAt: { $gte: currentMonthStart },
        },
      },
      {
        $group: {
          _id: "$order_status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Format response data
    const statsData = {
      // Revenue metrics
      totalRevenue: {
        current: currentRevenueStats.totalRevenue,
        previous: lastRevenueStats.totalRevenue,
        trend: calculateTrend(
          currentRevenueStats.totalRevenue,
          lastRevenueStats.totalRevenue
        ),
      },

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

      // Period information
      period: {
        current: {
          start: currentMonthStart.toISOString(),
          end: now.toISOString(),
        },
        previous: {
          start: lastMonthStart.toISOString(),
          end: lastMonthEnd.toISOString(),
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
