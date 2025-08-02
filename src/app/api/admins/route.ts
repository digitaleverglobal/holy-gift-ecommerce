import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { UserModel } from "@/features/auth/schema/user.schema";
import { StatusCodes } from "http-status-codes";
import { AdminValidation } from "@/features/admin/admins/validation/admin.validation";
import { env } from "@/config";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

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
      : { createdAt: -1 };

    // Fetch users with pagination
    const [users, total] = await Promise.all([
      AdminModel.find({})
        .select("-password")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      AdminModel.countDocuments(),
    ]);

    const response = {
      users,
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
    // Validate request body
    const userData = await validateRequestBody(
      request,
      AdminValidation.adminSchema
    );

    // Connect to database
    await connectToDatabase();
    if (userData.email === env.SUPERADMIN_MAIL) {
      const superAdminExists = await AdminModel.findOne({
        email: env.SUPERADMIN_MAIL,
      });
      // if (superAdminExists) {
      //   return createSuccessResponse(
      //     { message: "Superadmin already exists" },
      //     StatusCodes.CONFLICT
      //   );
      // }
      // Create superadmin user
      userData.role = "superadmin";
      userData.password = userData.password ?? env.SUPERADMIN_PASSWORD;

      const superAdmin = new AdminModel(userData);
      await superAdmin.save();

      return createSuccessResponse(superAdmin);
    }
    // Authenticate user
    const user = await authenticateRequest(request);
    // requireRole(user, "superadmin");
    // requireRole(user, "admin");
    requireRole(user, "superadmin", "admin");

    // Create user using Mongoose model
    const newUser = new AdminModel(userData);
    await newUser.save();

    // Return user without password (toJSON transform handles this)
    return createSuccessResponse(newUser.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
