import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateSupportTicketCategorySchema } from "@/features/admin/support/supportTicketCategory/validation/supportTicketCategory.validation";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import mongoose from "mongoose";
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

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid category ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find category by ID
    const category = await SupportTicketCategoryModel.findById(
      params.id
    ).lean();

    if (!category) {
      throw new NotFoundError("Support ticket category not found");
    }

    return createSuccessResponse(category);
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

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid category ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateSupportTicketCategorySchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if category name is being updated and already exists
    if (updateData.category_name) {
      const existingCategory = await SupportTicketCategoryModel.findOne({
        category_name: updateData.category_name.trim(),
        _id: { $ne: params.id },
      });

      if (existingCategory) {
        throw new BadRequestError("Category name already exists");
      }
    }

    // Update category
    const category = await SupportTicketCategoryModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!category) {
      throw new NotFoundError("Support ticket category not found");
    }

    return createSuccessResponse(category.toJSON());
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

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid category ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if category is being used by any support tickets
    const SupportModel = (
      await import("@/features/admin/support/support/schema/support.schema")
    ).SupportModel;
    const ticketsUsingCategory = await SupportModel.find({
      support_category: params.id,
    }).countDocuments();

    if (ticketsUsingCategory > 0) {
      throw new BadRequestError(
        "Cannot delete category. It is being used by one or more support tickets."
      );
    }

    // Delete category
    const category = await SupportTicketCategoryModel.findByIdAndDelete(
      params.id
    );

    if (!category) {
      throw new NotFoundError("Support ticket category not found");
    }

    return createSuccessResponse({
      message: "Support ticket category deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
