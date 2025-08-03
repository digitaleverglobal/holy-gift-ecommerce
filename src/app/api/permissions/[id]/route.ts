import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updatePermissionSchema } from "@/features/admin/permission/validation/permission.validation";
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

    // Find permission by ID
    const permission = await PermissionModel.findById(params.id).lean();

    if (!permission) {
      return createSuccessResponse(
        { message: "Permission not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(permission);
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
    const updateData = await validateRequestBody(
      request,
      updatePermissionSchema
    );

    // Connect to database
    await connectToDatabase();

    // If permission_code is being updated, check if it already exists
    if (updateData.permission_code) {
      const existingPermission = await PermissionModel.findOne({
        permission_code: updateData.permission_code.toUpperCase(),
        _id: { $ne: params.id }, // Exclude current permission
      });

      if (existingPermission) {
        return createSuccessResponse(
          { message: "Permission code already exists" },
          StatusCodes.BAD_REQUEST
        );
      }

      // Ensure permission_code is uppercase
      updateData.permission_code = updateData.permission_code.toUpperCase();
    }

    // Update permission
    const permission = await PermissionModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!permission) {
      return createSuccessResponse(
        { message: "Permission not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(permission.toJSON());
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

    // Check if permission is being used by any roles
    const RoleModel = (await import("@/features/admin/role/schema/role.schema"))
      .RoleModel;
    const rolesUsingPermission = await RoleModel.find({
      permissions: params.id,
    }).countDocuments();

    if (rolesUsingPermission > 0) {
      return createSuccessResponse(
        {
          message:
            "Cannot delete permission. It is being used by one or more roles.",
        },
        StatusCodes.BAD_REQUEST
      );
    }

    // Delete permission
    const permission = await PermissionModel.findByIdAndDelete(params.id);

    if (!permission) {
      return createSuccessResponse(
        { message: "Permission not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({
      message: "Permission deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
