import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { AdminValidation } from "@/features/admin/admins/validation/admin.validation";
import { env } from "@/config";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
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
      const searchParams = new URL(request.url).searchParams;
      const { page, limit } = validateSearchParams(
        searchParams,
        paginationSchema
      );
      return createSuccessResponse({
        users: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false,
        },
      });
    }

    // Connect to database
    await connectToDatabase();

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role") || "";
    const status = searchParams.get("status") || "";
    const fetchAll = searchParams.get("all") === "true"; // Flag to fetch all users without pagination

    // Calculate skip value for pagination
    const skip = fetchAll ? 0 : (page - 1) * limit;
    const effectiveLimit = fetchAll ? 0 : limit; // 0 limit means no limit in MongoDB

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { createdAt: -1 };

    // Build filter query
    const filterQuery: any = {};

    // Search filter (name or email)
    if (search) {
      filterQuery.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Role filter - filter by admin_role field (ObjectId reference)
    if (role && role !== "all") {
      // Check if it's a valid ObjectId format for admin_role
      if (role.match(/^[0-9a-fA-F]{24}$/)) {
        filterQuery.admin_role = role;
      } else {
        // If it's not ObjectId format, filter by role enum field
        filterQuery.role = role;
      }
    }

    // Status filter
    if (status && status !== "all") {
      if (status === "active") {
        filterQuery.isActive = true;
      } else if (status === "inactive") {
        filterQuery.isActive = false;
      }
    }

    // Agent incentive: only admins with agent_status = active (CS/TS agents)
    const agentStatus = searchParams.get("agent_status") || "";
    if (agentStatus && agentStatus !== "all") {
      filterQuery.agent_status = agentStatus;
    }

    // Always exclude masteradmin from results (superior role, not manageable)
    filterQuery.role = { $ne: "masteradmin" };

    // Exclude superadmin from results (for assignment dropdowns, etc.)
    const excludeSuperadmin = searchParams.get("exclude_superadmin") === "true";
    if (excludeSuperadmin) {
      filterQuery.role = { $ne: "superadmin" };
    }

    // Fetch users with pagination and filtering
    const [users, total] = await Promise.all([
      AdminModel.find(filterQuery)
        .select("-password")
        .populate({ path: "admin_role", model: RoleModel })
        .sort(sortObj)
        .skip(skip)
        .limit(effectiveLimit)
        .lean(),
      AdminModel.countDocuments(filterQuery),
    ]);

    const response = {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const userData = await validateRequestBody(
      request,
      AdminValidation.createAdminSchema
    );
    // Connect to database
    await connectToDatabase();
    const isExist = await AdminModel.findOne({
      email: userData.email,
    });
    if (isExist) {
      throw new AlreadyExistsError("Admin with this email already exists");
    }

    // Employee ID must be unique across all admins/employees
    if (userData.employee_id) {
      const existingId = await AdminModel.findOne({
        employee_id: userData.employee_id,
      });
      if (existingId) {
        throw new AlreadyExistsError(
          `Employee ID "${userData.employee_id}" already exists`
        );
      }
    }

    if (userData.email === env.SUPERADMIN_MAIL) {
      // Create superadmin user
      userData.role = "superadmin";
      userData.password = userData.password ?? env.SUPERADMIN_PASSWORD;

      const superAdmin = new AdminModel(userData);
      await superAdmin.save();

      return createSuccessResponse(superAdmin);
    }
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Create user using Mongoose model
    const newUser = new AdminModel(userData);
    await newUser.save();

    // Return user without password (toJSON transform handles this)
    return createSuccessResponse(newUser.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
