import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import {
  AlreadyExistsError,
  BadRequestError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { validateRequestBody } from "@/utils/validation";
import { AdminValidation } from "@/features/admin/admins/validation/admin.validation";
import bcrypt from "bcryptjs";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { CategoryValidation } from "@/features/admin/categories/validation/categoryValidation";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    const categoryId = params.id;

    const admin = await CategoryModel.findById(categoryId);

    if (!admin) {
      throw new NotFoundError("Admin not found");
    }

    return createSuccessResponse(admin.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Validate request body
    const categoryData = await validateRequestBody(
      request,
      CategoryValidation.updateCategorySchema
    );

    await connectToDatabase();

    // Authenticate and authorize
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Check if the admin exists
    const existingCategory = await CategoryModel.findById(params.id);
    if (!existingCategory) {
      throw new NotFoundError("Category not found");
    }

    // If updating email, check for uniqueness
    if (categoryData.slug) {
      const emailExists = await CategoryModel.findOne({
        slug: categoryData.slug,
      });
      if (emailExists) {
        throw new AlreadyExistsError("Category with this slug already exists");
      }
    }

    // Update fields
    Object.assign(existingCategory, categoryData);
    await existingCategory.save();

    return createSuccessResponse(existingCategory.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    // Authenticate and authorize
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Check if category exists
    const category = await CategoryModel.findById(params.id);
    if (!category) {
      throw new NotFoundError("Category not found.");
    }

    // Check if category has any children
    const hasChildren = await CategoryModel.exists({
      parent_category: category._id,
    });

    if (hasChildren) {
      throw new BadRequestError(
        "Cannot delete category with child categories. Please delete or reassign its children first."
      );
    }

    // Delete category
    await CategoryModel.findByIdAndDelete(params.id);

    return createSuccessResponse(
      { message: "Category deleted successfully", id: params.id },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
