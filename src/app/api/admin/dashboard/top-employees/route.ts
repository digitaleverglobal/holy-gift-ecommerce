import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  OrderModel,
  RoleModel,
  ensureModelsRegistered,
} from "@/database/models";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { z } from "zod";

// Validation schema for query parameters
const topEmployeesQuerySchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(10),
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
      const url = new URL(request.url);
      const queryParams = Object.fromEntries(url.searchParams.entries());
      const validatedParams = topEmployeesQuerySchema.parse(queryParams);
      const { dateFrom, dateTo } = validatedParams;

      const now = new Date();
      const startDate = dateFrom
        ? new Date(dateFrom)
        : new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = dateTo ? new Date(dateTo) : now;

      return createSuccessResponse({
        employees: [],
        totalEmployees: 0,
        totalRevenue: 0,
        totalOrders: 0,
        period: {
          start: startDate.toISOString(),
          end: endDate.toISOString(),
        },
      });
    }

    // Parse and validate query parameters
    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const validatedParams = topEmployeesQuerySchema.parse(queryParams);

    const { dateFrom, dateTo, limit } = validatedParams;

    // Get all employees with admin role first
    const employees = await AdminModel.find({
      role: "admin",
      isActive: { $ne: false },
    })
      .select("_id name email phone image role admin_role")
      .populate({
        path: "admin_role",
        model: RoleModel,
        select: "role_name slug",
      });

    if (!employees || employees.length === 0) {
      return createSuccessResponse({
        employees: [],
        totalEmployees: 0,
        totalRevenue: 0,
        totalOrders: 0,
        period: {
          start: new Date().toISOString(),
          end: new Date().toISOString(),
        },
      });
    }

    const employeeIds = employees.map((emp) => emp._id);

    // Build date filter
    const dateFilter: any = {};
    if (dateFrom || dateTo) {
      if (dateFrom) {
        dateFilter.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        dateFilter.$lte = new Date(dateTo);
      }
    }

    // Build match stage for aggregation
    let matchStage: any = {
      assigned_to: { $in: employeeIds },
      order_status: {
        $in: ["completed", "delivered", "hand_delivery_completed"],
      }, // Include all completed order types
    };

    // Add date filter if provided
    if (Object.keys(dateFilter).length > 0) {
      matchStage.createdAt = dateFilter;
    }

    console.log("👥 Top Employees Query:", {
      employeeCount: employeeIds.length,
      matchStage,
      statuses: ["completed", "delivered", "hand_delivery_completed"],
    });

    // Build aggregation pipeline for top employees
    const pipeline: any[] = [
      {
        $match: matchStage,
      },
      {
        $group: {
          _id: "$assigned_to",
          totalOrders: { $sum: 1 },
          totalAmount: { $sum: "$grand_total" },
          avgOrderValue: { $avg: "$grand_total" },
          firstOrderDate: { $min: "$createdAt" },
          lastOrderDate: { $max: "$createdAt" },
        },
      },
      {
        $sort: { totalAmount: -1 }, // Sort by total amount descending
      },
      {
        $limit: limit, // Top employees based on limit
      },
    ];

    // Get performance data
    const performanceResults = await OrderModel.aggregate(pipeline);

    console.log("👥 Top Employees Result:", {
      count: performanceResults.length,
      employees: performanceResults.map((e) => ({
        id: e._id,
        orders: e.totalOrders,
        amount: e.totalAmount,
      })),
    });

    // Create a map for quick lookup
    const performanceMap = new Map(
      performanceResults.map((result) => [result._id.toString(), result])
    );

    // Combine employee data with performance data
    const topEmployeesData = employees
      .map((employee) => {
        const performance = performanceMap.get(employee._id.toString());

        // Only include employees who have completed orders
        if (!performance) return null;

        // admin_role is the assigned job role (ref: Role); fall back to the
        // coarse access level when an employee has no role assigned
        const adminRole = employee.admin_role as
          | { role_name?: string; slug?: string }
          | undefined;

        return {
          employeeId: employee._id.toString(),
          employeeName: employee.name,
          employeeEmail: employee.email,
          employeeRole: adminRole?.role_name || employee.role,
          employeeRoleSlug: adminRole?.slug,
          totalOrders: performance.totalOrders,
          totalAmount: Math.round(performance.totalAmount * 100) / 100,
          avgOrderValue: Math.round(performance.avgOrderValue * 100) / 100,
          firstOrderDate: performance.firstOrderDate,
          lastOrderDate: performance.lastOrderDate,
        };
      })
      .filter(
        (employee): employee is NonNullable<typeof employee> =>
          employee !== null
      ) // Remove null entries with proper type guard
      .sort((a, b) => b.totalAmount - a.totalAmount) // Sort by total amount descending
      .slice(0, limit); // Limit results

    // Calculate totals
    const totalEmployees = topEmployeesData.length;
    const totalRevenue = topEmployeesData.reduce(
      (sum, employee) => sum + employee.totalAmount,
      0
    );
    const totalOrders = topEmployeesData.reduce(
      (sum, employee) => sum + employee.totalOrders,
      0
    );

    // Set period dates for response
    const now = new Date();
    const startDate = dateFrom
      ? new Date(dateFrom)
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = dateTo ? new Date(dateTo) : now;

    const statsData = {
      employees: topEmployeesData,
      totalEmployees,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      },
    };

    return createSuccessResponse(
      statsData,
      200,
      "Top employees fetched successfully"
    );
  } catch (error) {
    console.error("Top employees API error:", error);
    return handleApiError(error);
  }
}
