import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { AdminValidation } from "@/features/admin/admins/validation/admin.validation";
import { env } from "@/config";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import { RoleModel } from "@/features/admin/role/schema/role.schema";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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
      : { createdAt: -1 };

    // Fetch users with pagination
    const [users, total] = await Promise.all([
      AdminModel.find({})
        .select("-password")
        .populate({ path: "admin_role", model: RoleModel })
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
      AdminValidation.createAdminSchema
    );
    // Connect to database
    await connectToDatabase();
    const isExist = await AdminModel.findOne({
      email: userData.email,
    });
    if (isExist) {
      throw new AlreadyExistsError("Admin with this email already exists");
    }

    if (userData.email === env.SUPERADMIN_MAIL) {
      // Create superadmin user
      userData.role = "superadmin";
      userData.password = userData.password ?? env.SUPERADMIN_PASSWORD;

      const superAdmin = new AdminModel(userData);
      await superAdmin.save();

      return createSuccessResponse(superAdmin);
    }
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Create user using Mongoose model
    const newUser = new AdminModel(userData);
    await newUser.save();

    // Return user without password (toJSON transform handles this)
    return createSuccessResponse(newUser.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
