import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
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
import { AdminModel } from "@/database/models";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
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

    // Fetch roles with populated permissions
    const roles = await RoleModel.find({})
      .populate({ path: "permissions", model: PermissionModel })
      .sort(sortObj)
      .skip(skip)
      // .limit(limit)
      .lean();

    // Fetch user counts for each role using a simpler approach
    const userCounts = [];
    for (const role of roles) {
      const count = await AdminModel.countDocuments({
        admin_role: role._id,
        isActive: true,
      });
      userCounts.push({
        _id: (role._id as any).toString(),
        count,
      });
    }

    // Create a map of role ID to user count for efficient lookup
    const userCountMap = new Map(
      userCounts.map((uc: { _id: string; count: number }) => [uc._id, uc.count])
    );

    // Add usersCount to each role
    const rolesWithUserCount = roles.map((role) => ({
      ...role,
      usersCount: userCountMap.get((role?._id as string)?.toString()) || 0,
    }));
    console.log(rolesWithUserCount, "<-");

    // Get total role count
    const total = await RoleModel.countDocuments();

    const response = {
      roles: rolesWithUserCount,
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
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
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
