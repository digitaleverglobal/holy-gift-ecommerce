import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateRoleSchema } from "@/features/admin/role/validation/role.validation";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
// Import Permission model to ensure it's registered
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import { StatusCodes } from "http-status-codes";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    // Find role by ID with populated permissions
    const role = await RoleModel.findById(params.id)
      .populate("permissions")
      .lean();

    if (!role) {
      return createSuccessResponse(
        { message: "Role not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(role);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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
    const updateData = await validateRequestBody(request, updateRoleSchema);

    // Connect to database
    await connectToDatabase();

    // Ensure Permission model is registered
    PermissionModel.collection.name;

    // Update role (the pre-save middleware will handle slug generation)
    const role = await RoleModel.findByIdAndUpdate(params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate("permissions");

    if (!role) {
      return createSuccessResponse(
        { message: "Role not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(role.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // Check if role is being used by any users
    const UserModel = (await import("@/features/auth/schema/user.schema"))
      .UserModel;
    const usersWithRole = await UserModel.find({
      role: params.id,
    }).countDocuments();

    if (usersWithRole > 0) {
      return createSuccessResponse(
        {
          message: "Cannot delete role. It is being used by one or more users.",
        },
        StatusCodes.BAD_REQUEST
      );
    }

    // Delete role
    const role = await RoleModel.findByIdAndDelete(params.id);

    if (!role) {
      return createSuccessResponse(
        { message: "Role not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({ message: "Role deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
