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
import { updateVariantAttributeSchema } from "@/features/admin/products/validation/variantAttribute.validation";
import { ensureModelsRegistered } from "@/database/models";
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

    // Safe mode check - return null data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant attribute ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel } = ensureModelsRegistered();

    // Find variant attribute by ID with populated references
    const variantAttribute = await VariantAttributeModel.findById(id)
      .populate("variant_id", "SKU regular_price special_price")
      .populate("attribute_id", "attribute_name")
      .populate("attribute_item_id", "item_name")
      .lean();

    if (!variantAttribute) {
      throw new NotFoundError("Variant attribute not found");
    }

    return createSuccessResponse(variantAttribute);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.CREATE, PERMISSIONS.PRODUCT.EDIT]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant attribute ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateVariantAttributeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel } = ensureModelsRegistered();

    // Check if updating to an attribute that already exists for this variant
    if (updateData.attribute_id && updateData.variant_id) {
      const existingAttribute = await VariantAttributeModel.findOne({
        variant_id: updateData.variant_id,
        attribute_id: updateData.attribute_id,
        _id: { $ne: id },
      });

      if (existingAttribute) {
        throw new BadRequestError(
          "This variant already has this attribute assigned"
        );
      }
    }

    // Update variant attribute
    const variantAttribute = await VariantAttributeModel.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).populate([
      { path: "variant_id", select: "SKU regular_price special_price" },
      { path: "attribute_id", select: "attribute_name" },
      { path: "attribute_item_id", select: "item_name" },
    ]);

    if (!variantAttribute) {
      throw new NotFoundError("Variant attribute not found");
    }

    return createSuccessResponse(variantAttribute.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.EDIT, PERMISSIONS.PRODUCT.DELETE]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant attribute ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel } = ensureModelsRegistered();

    // Delete variant attribute
    const variantAttribute = await VariantAttributeModel.findByIdAndDelete(id);

    if (!variantAttribute) {
      throw new NotFoundError("Variant attribute not found");
    }

    return createSuccessResponse({
      message: "Variant attribute deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
