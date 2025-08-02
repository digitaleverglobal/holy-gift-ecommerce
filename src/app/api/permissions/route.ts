import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createPermissionSchema,
  paginationSchema,
<<<<<<< HEAD
} from "@/features/admin/role/validation/role.validation";
import { PermissionModel } from "@/features/admin/role/schema/permission.schema";
=======
} from "@/features/permission/validation/permission.validation";
import { PermissionModel } from "@/features/permission/schema/permission.schema";
import { StatusCodes } from "http-status-codes";
>>>>>>> b396f23acb1b68289bf87d278ca8ee1dcbb097df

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

    // Fetch permissions with pagination
    const [permissions, total] = await Promise.all([
      PermissionModel.find({}).sort(sortObj).skip(skip).limit(limit).lean(),
      PermissionModel.countDocuments(),
    ]);

    const response = {
      permissions,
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
    const permissionData = await validateRequestBody(
      request,
      createPermissionSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if permission code already exists
    const existingPermission = await PermissionModel.findOne({
      permission_code: permissionData.permission_code.toUpperCase(),
    });

    if (existingPermission) {
      return createSuccessResponse(
        { message: "Permission code already exists" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Create permission using Mongoose model
    const permission = new PermissionModel({
      ...permissionData,
      permission_code: permissionData.permission_code.toUpperCase(),
    });
    await permission.save();

    return createSuccessResponse(permission.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
