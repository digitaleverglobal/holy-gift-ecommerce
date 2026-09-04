import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updatePermissionSchema } from "@/features/admin/permission/validation/permission.validation";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
    }

    // Connect to database
    await connectToDatabase();

    // Find permission by ID
    const permission = await PermissionModel.findById(params.id).lean();

    if (!permission) {
      throw new NotFoundError("Permission not found");
    }

    return createSuccessResponse(permission);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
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
        throw new BadRequestError("Permission code already exists");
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
      throw new NotFoundError("Permission not found");
    }

    return createSuccessResponse(permission.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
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
      throw new BadRequestError(
        "Cannot delete permission. It is being used by one or more roles."
      );
    }

    // Delete permission
    const permission = await PermissionModel.findByIdAndDelete(params.id);

    if (!permission) {
      throw new NotFoundError("Permission not found");
    }

    return createSuccessResponse({
      message: "Permission deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
