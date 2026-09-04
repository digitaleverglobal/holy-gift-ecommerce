import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateRoleSchema } from "@/features/admin/role/validation/role.validation";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
// Import Permission model to ensure it's registered
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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
      return createSuccessResponse([]);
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
      throw new NotFoundError("Role not found");
    }

    return createSuccessResponse(role);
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
      return createSuccessResponse([]);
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
      throw new NotFoundError("Role not found");
    }

    return createSuccessResponse(role.toJSON());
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
      return createSuccessResponse([]);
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
      throw new BadRequestError(
        "Cannot delete role. It is being used by one or more users."
      );
    }

    // Delete role
    const role = await RoleModel.findByIdAndDelete(params.id);

    if (!role) {
      throw new NotFoundError("Role not found");
    }

    return createSuccessResponse({ message: "Role deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
