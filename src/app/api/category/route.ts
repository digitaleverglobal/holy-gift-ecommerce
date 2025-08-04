import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { AdminValidation } from "@/features/admin/admins/validation/admin.validation";
import { env } from "@/config";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { CategoryValidation } from "@/features/admin/categories/validation/categoryValidation";
import { revalidatePath } from "next/cache";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Connect to database
    await connectToDatabase();

    // Fetch all categories without nesting or pagination
    const categories = await CategoryModel.find({})
      .sort({ createdAt: -1 })
      .lean();

    return createSuccessResponse({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");
    // Validate request body
    const categoryData = await validateRequestBody(
      request,
      CategoryValidation.categoryValidationSchema
    );
    // Connect to database
    await connectToDatabase();
    const isExist = await CategoryModel.findOne({
      title: categoryData.title,
      slug: categoryData.slug,
    });
    if (isExist) {
      throw new AlreadyExistsError("Category already exists");
    }

    // Create user using Mongoose model
    const newCategory = new CategoryModel(categoryData);
    await newCategory.save();
    // Revalidate the path to update the cache
    revalidatePath("/admin/product-management/categories");
    return createSuccessResponse(newCategory.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
