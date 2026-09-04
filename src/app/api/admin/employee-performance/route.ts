import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  OrderModel,
  ensureModelsRegistered,
} from "@/database/models";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { z } from "zod";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for query parameters
const employeePerformanceQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().default("performancePercentage"),
  order: z.enum(["asc", "desc"]).default("desc"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  employeeId: z.string().optional(),
  performanceRange: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    await ensureModelsRegistered();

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

    // Parse and validate query parameters
    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const validatedParams = employeePerformanceQuerySchema.parse(queryParams);

    const {
      page,
      limit,
      sort,
      order,
      startDate,
      endDate,
      employeeId,
      performanceRange,
    } = validatedParams;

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

    // Build employee filter - only get admins with role "admin" (employees)
    const employeeFilter: any = { role: "admin", isActive: true };
    if (employeeId) {
      employeeFilter._id = employeeId;
    }

    // Get all employees
    const employees = await AdminModel.find(employeeFilter).select(
      "name email phone image role createdAt"
    );

    if (employees.length === 0) {
      return createSuccessResponse({
        employees: [],
        pagination: {
          page: 1,
          limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false,
        },
      });
    }

    // Get employee IDs
    const employeeIds = employees.map((emp) => emp._id);

    // Build aggregation pipeline for orders performance
    const pipeline: any[] = [
      {
        $match: {
          assigned_to: { $in: employeeIds },
          ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter }),
        },
      },
      {
        $group: {
          _id: "$assigned_to",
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
          totalOrderAmount: { $sum: "$grand_total" },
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

    // Get performance data
    const performanceResults = await OrderModel.aggregate(pipeline);

    // Create a map for quick lookup
    const performanceMap = new Map(
      performanceResults.map((result) => [result._id.toString(), result])
    );

    // Combine employee data with performance data
    const employeePerformanceData = employees.map((employee) => {
      const performance = performanceMap.get(employee._id.toString()) || {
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
        totalOrderAmount: 0,
        lastOrderDate: null,
      };

      return {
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
        totalOrderAmount: performance.totalOrderAmount || 0,
        lastActiveDate: performance.lastOrderDate,
      };
    });

    // Apply performance range filter
    let filteredData = employeePerformanceData;
    if (performanceRange && performanceRange !== "all") {
      const [min, max] = performanceRange.split("-").map(Number);
      filteredData = employeePerformanceData.filter((employee) => {
        const percentage = employee.performancePercentage;
        // For all ranges, use inclusive boundaries
        return percentage >= min && percentage <= max;
      });
    }

    // Sort the data
    filteredData.sort((a, b) => {
      let aValue, bValue;

      switch (sort) {
        case "name":
          aValue = a.employee.name || "";
          bValue = b.employee.name || "";
          break;
        case "totalAssigned":
          aValue = a.totalAssigned;
          bValue = b.totalAssigned;
          break;
        case "completedOrders":
          aValue = a.completedOrders;
          bValue = b.completedOrders;
          break;
        case "performancePercentage":
        default:
          aValue = a.performancePercentage;
          bValue = b.performancePercentage;
          break;
      }

      if (order === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    // Pagination
    const total = filteredData.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const paginatedData = filteredData.slice(offset, offset + limit);

    const pagination = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };

    return createSuccessResponse({
      employees: paginatedData,
      pagination,
    });
  } catch (error) {
    console.error("Error fetching employee performance:", error);
    return handleApiError(error);
  }
}
