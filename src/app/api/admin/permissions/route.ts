import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import { createPermissionSchema } from "@/features/admin/permission/validation/permission.validation";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({ permissions: {} });
    }

    // Connect to database
    await connectToDatabase();

    // Fetch permissions and group them by feature_name
    const permissions = await PermissionModel.find({})
      .sort({ feature_name: 1, permission_code: 1 })
      .lean();

    // Group permissions by feature_name
    const groupedPermissions = permissions.reduce((acc, perm) => {
      if (!acc[perm.feature_name]) {
        acc[perm.feature_name] = [];
      }
      acc[perm.feature_name].push(perm);
      return acc;
    }, {} as Record<string, typeof permissions>);

    return createSuccessResponse({ permissions: groupedPermissions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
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

    // Parse request body
    const rawBody = await request.json();

    const permissionsArray = Array.isArray(rawBody) ? rawBody : [rawBody];
    const permissionDataArray = permissionsArray.map((item) =>
      createPermissionSchema.parse(item)
    );
    // Connect to database
    await connectToDatabase();

    const createdPermissions = [];
    const skippedPermissions = [];

    for (const data of permissionDataArray) {
      const code = data.permission_code.toUpperCase();

      // Check if exists
      const existing = await PermissionModel.findOne({
        permission_code: code,
      });

      if (existing) {
        skippedPermissions.push(code);
        continue;
      }

      // Create permission
      const permission = new PermissionModel({
        ...data,
        permission_code: code,
      });
      await permission.save();
      createdPermissions.push(permission.toJSON());
    }

    return createSuccessResponse(
      {
        created: createdPermissions,
        skipped: skippedPermissions,
      },
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
