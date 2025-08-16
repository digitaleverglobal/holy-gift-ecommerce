import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createUserSchema,
  paginationSchema,
} from "@/features/auth/validation/user.validation";
import { UserModel } from "@/features/auth/schema/user.schema";
import { StatusCodes } from "http-status-codes";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const user = await authenticateRequest(request);
    requireRole(user, "admin");
    requireRole(user, "superadmin");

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
      UserModel.find({})
        .select("-password")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      UserModel.countDocuments(),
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
    const userData = await validateRequestBody(request, createUserSchema);

    // Connect to database
    await connectToDatabase();

    // Create user using Mongoose model
    const user = new UserModel(userData);
    await user.save();

    // Return user without password (toJSON transform handles this)
    return createSuccessResponse(user.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
