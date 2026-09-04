import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  OrderModel,
  CustomerModel,
  ensureModelsRegistered,
} from "@/database/models";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { z } from "zod";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for query parameters
const employeeDetailQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    // Ensure all models are registered
    ensureModelsRegistered();

    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      return createSuccessResponse(null, 401, "Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { id: employeeId } = await params;

    // Validate employee ID
    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return createSuccessResponse(null, 400, "Invalid employee ID");
    }

    // Parse and validate query parameters
    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const validatedParams = employeeDetailQuerySchema.parse(queryParams);
    const { startDate, endDate } = validatedParams;

    // Find the employee
    const employee = await AdminModel.findOne({
      _id: employeeId,
      role: "admin",
      isActive: true,
    }).select("name email phone image role createdAt");

    if (!employee) {
      return createSuccessResponse(null, 404, "Employee not found");
    }

    // Build date filter
    const dateFilter: any = {};
    if (startDate || endDate) {
      if (startDate) {
        dateFilter.$gte = new Date(startDate);
      }
      if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        dateFilter.$lte = endOfDay;
      }
    }

    // Get performance metrics
    const performancePipeline = [
      {
        $match: {
          assigned_to: new mongoose.Types.ObjectId(employeeId),
          ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter }),
        },
      },
      {
        $group: {
          _id: null,
          totalAssigned: { $sum: 1 },
          totalAssignedAmount: { $sum: "$grand_total" },
          completedOrders: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "completed"] }, 1, 0],
            },
          },
          completedAmount: {
            $sum: {
              $cond: [
                { $eq: ["$order_status", "completed"] },
                "$grand_total",
                0,
              ],
            },
          },
          deliveredOrders: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "delivered"] }, 1, 0],
            },
          },
          deliveredAmount: {
            $sum: {
              $cond: [
                { $eq: ["$order_status", "delivered"] },
                "$grand_total",
                0,
              ],
            },
          },
          cancelledOrders: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "cancelled"] }, 1, 0],
            },
          },
          cancelledAmount: {
            $sum: {
              $cond: [
                { $eq: ["$order_status", "cancelled"] },
                "$grand_total",
                0,
              ],
            },
          },
          pendingOrders: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "pending"] }, 1, 0],
            },
          },
          pendingAmount: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "pending"] }, "$grand_total", 0],
            },
          },
          processingOrders: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "processing"] }, 1, 0],
            },
          },
          inCourierOrders: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "in_courier"] }, 1, 0],
            },
          },
          returnedOrders: {
            $sum: {
              $cond: [
                {
                  $in: ["$order_status", ["returned", "partially_returned"]],
                },
                1,
                0,
              ],
            },
          },
          otherStatusOrders: {
            $sum: {
              $cond: [
                {
                  $not: {
                    $in: [
                      "$order_status",
                      [
                        "completed",
                        "delivered",
                        "cancelled",
                        "pending",
                        "processing",
                        "in_courier",
                        "returned",
                        "partially_returned",
                      ],
                    ],
                  },
                },
                1,
                0,
              ],
            },
          },
          lastOrderDate: { $max: "$createdAt" },
        },
      },
      {
        $addFields: {
          performancePercentage: {
            $cond: [
              { $gt: ["$totalAssigned", 0] },
              {
                $multiply: [
                  {
                    $divide: ["$completedOrders", "$totalAssigned"],
                  },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
    ];

    const performanceResult = await OrderModel.aggregate(performancePipeline);
    const performance = performanceResult[0] || {
      totalAssigned: 0,
      totalAssignedAmount: 0,
      completedOrders: 0,
      completedAmount: 0,
      deliveredOrders: 0,
      deliveredAmount: 0,
      cancelledOrders: 0,
      cancelledAmount: 0,
      pendingOrders: 0,
      pendingAmount: 0,
      processingOrders: 0,
      inCourierOrders: 0,
      returnedOrders: 0,
      otherStatusOrders: 0,
      performancePercentage: 0,
      lastOrderDate: null,
    };

    // Get recent orders
    const recentOrders = await OrderModel.find({
      assigned_to: employeeId,
      ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter }),
    })
      .populate("customer", "name phone")
      .select("reference_no order_status grand_total createdAt customer")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Get status breakdown for detailed view
    const statusBreakdown = {
      pending: performance.pendingOrders,
      processing: performance.processingOrders,
      completed: performance.completedOrders,
      delivered: performance.deliveredOrders,
      cancelled: performance.cancelledOrders,
      returned: performance.returnedOrders,
      in_courier: performance.inCourierOrders,
      others: performance.otherStatusOrders,
    };

    // Get performance history (last 30 days by default if no date filter)
    const historyStartDate = startDate
      ? new Date(startDate)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const historyEndDate = endDate ? new Date(endDate) : new Date();

    const performanceHistoryPipeline = [
      {
        $match: {
          assigned_to: new mongoose.Types.ObjectId(employeeId),
          createdAt: {
            $gte: historyStartDate,
            $lte: historyEndDate,
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          assigned: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$order_status", "completed"] }, 1, 0],
            },
          },
        },
      },
      {
        $addFields: {
          performancePercentage: {
            $cond: [
              { $gt: ["$assigned", 0] },
              {
                $multiply: [{ $divide: ["$completed", "$assigned"] }, 100],
              },
              0,
            ],
          },
        },
      },
      {
        $sort: { _id: 1 as 1 },
      },
    ];

    const performanceHistory = await OrderModel.aggregate(
      performanceHistoryPipeline
    );

    // Format response
    const employeeDetail = {
      _id: employee._id.toString(),
      employee: {
        _id: employee._id.toString(),
        name: employee.name,
        email: employee.email,
        phone: employee.phone,
        image: employee.image,
        role: employee.role,
      },
      totalAssigned: performance.totalAssigned,
      totalAssignedAmount: performance.totalAssignedAmount || 0,
      completedOrders: performance.completedOrders,
      completedAmount: performance.completedAmount || 0,
      deliveredOrders: performance.deliveredOrders,
      deliveredAmount: performance.deliveredAmount || 0,
      cancelledOrders: performance.cancelledOrders,
      cancelledAmount: performance.cancelledAmount || 0,
      pendingOrders: performance.pendingOrders,
      pendingAmount: performance.pendingAmount || 0,
      processingOrders: performance.processingOrders,
      inCourierOrders: performance.inCourierOrders,
      returnedOrders: performance.returnedOrders,
      otherStatusOrders: performance.otherStatusOrders,
      performancePercentage:
        Math.round(performance.performancePercentage * 100) / 100,
      totalOrderAmount: performance.totalAssignedAmount || 0,
      lastActiveDate: performance.lastOrderDate,
      statusBreakdown,
      recentOrders: recentOrders.map((order) => ({
        _id: order._id.toString(),
        reference_no: order.reference_no,
        order_status: order.order_status,
        grand_total: order.grand_total,
        createdAt: order.createdAt?.toISOString() || new Date().toISOString(),
        customer: order.customer,
      })),
      performanceHistory: performanceHistory.map((item) => ({
        date: item._id,
        assigned: item.assigned,
        completed: item.completed,
        performancePercentage:
          Math.round(item.performancePercentage * 100) / 100,
      })),
    };

    return createSuccessResponse(employeeDetail);
  } catch (error) {
    console.error("Error fetching employee performance detail:", error);
    return handleApiError(error);
  }
}
