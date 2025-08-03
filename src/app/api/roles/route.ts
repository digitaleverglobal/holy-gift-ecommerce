import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createRoleSchema,
  paginationSchema,
} from "@/features/admin/role/validation/role.validation";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
// Import Permission model to ensure it's registered
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import { StatusCodes } from "http-status-codes";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);

    // Check if user has either admin or superadmin role
    if (!["admin", "superadmin"].includes(user.role)) {
      return createSuccessResponse(
        { message: "Access denied. Admin or SuperAdmin role required." },
        StatusCodes.FORBIDDEN
      );
    }

    // Connect to database
    await connectToDatabase();

    // Ensure Permission model is registered
    PermissionModel.collection.name;

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch roles with populated permissions and pagination
    const [roles, total] = await Promise.all([
      RoleModel.find({})
        .populate("permissions")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      RoleModel.countDocuments(),
    ]);

    const response = {
      roles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);

    // Check if user has either admin or superadmin role
    if (!["admin", "superadmin"].includes(user.role)) {
      return createSuccessResponse(
        { message: "Access denied. Admin or SuperAdmin role required." },
        StatusCodes.FORBIDDEN
      );
    }

    // Validate request body
    const roleData = await validateRequestBody(request, createRoleSchema);

    // Connect to database
    await connectToDatabase();

    // Ensure Permission model is registered
    PermissionModel.collection.name;

    // Create role using Mongoose model
    const role = new RoleModel(roleData);
    await role.save();

    // Only populate permissions if they exist
    if (role.permissions && role.permissions.length > 0) {
      await role.populate("permissions");
    }

    return createSuccessResponse(role.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
