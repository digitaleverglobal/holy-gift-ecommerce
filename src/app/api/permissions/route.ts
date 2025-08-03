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
} from "@/features/admin/permission/validation/permission.validation";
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

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const feature_name = searchParams.get("feature_name");

    // Build filter object
    const filter: any = {};
    if (feature_name) {
      filter.feature_name = feature_name;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch permissions with pagination and filtering
    const [permissions, total] = await Promise.all([
      PermissionModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      PermissionModel.countDocuments(filter),
    ]);

    const response = {
      permissions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        feature_name: feature_name || null,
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

    // Create permission using Mongoose model
    const permission = new PermissionModel({
      ...permissionData,
      permission_code: permissionData.permission_code.toUpperCase(),
    });

    try {
      await permission.save();
      return createSuccessResponse(permission.toJSON(), StatusCodes.CREATED);
    } catch (saveError: any) {
      // Handle duplicate key error specifically
      if (saveError.code === 11000) {
        return createSuccessResponse(
          { message: "Permission code already exists" },
          StatusCodes.BAD_REQUEST
        );
      }
      throw saveError;
    }
  } catch (error) {
    return handleApiError(error);
  }
}
