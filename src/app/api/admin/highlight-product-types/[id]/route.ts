import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateHighlightProductTypeSchema } from "@/features/admin/highlight-products/validation";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import mongoose from "mongoose";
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid highlight product type ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find highlight product type by ID
    const highlightProductType = await HighlightProductTypeModel.findById(
      id
    ).lean();

    if (!highlightProductType) {
      throw new NotFoundError("Highlight product type not found");
    }

    return createSuccessResponse(highlightProductType);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.HIGHLIGHT.VIEW]);
  if (denied) return denied;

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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid highlight product type ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateHighlightProductTypeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if display order is being updated and already exists
    if (updateData.display_order !== undefined) {
      const existingType = await HighlightProductTypeModel.findOne({
        display_order: updateData.display_order,
        status: "active",
        _id: { $ne: id },
      });

      if (existingType) {
        throw new BadRequestError(
          "Display order already exists for active highlight product types"
        );
      }
    }

    // Update highlight product type
    const highlightProductType =
      await HighlightProductTypeModel.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

    if (!highlightProductType) {
      throw new NotFoundError("Highlight product type not found");
    }

    return createSuccessResponse(highlightProductType.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.HIGHLIGHT.VIEW]);
  if (denied) return denied;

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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid highlight product type ID format");
    }

    // Connect to database
    await connectToDatabase();

    // First, delete all associated highlight products
    const deletedProducts = await HighlightProductModel.deleteMany({
      highlight_type_id: id,
    });

    // Delete highlight product type
    const highlightProductType =
      await HighlightProductTypeModel.findByIdAndDelete(id);

    if (!highlightProductType) {
      throw new NotFoundError("Highlight product type not found");
    }

    return createSuccessResponse({
      message: "Highlight product type deleted successfully",
      deletedProducts: deletedProducts.deletedCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
