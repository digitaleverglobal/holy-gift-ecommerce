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
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import mongoose from "mongoose";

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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant attribute ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find variant attribute by ID with populated references
    const variantAttribute = await VariantAttributeModel.findById(id)
      .populate("variant_id", "SKU regular_price special_price")
      .populate("attribute_name", "name")
      .populate("attribute_value", "item_name")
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
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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

    // Check if updating to an attribute that already exists for this variant
    if (updateData.attribute_name && updateData.variant_id) {
      const existingAttribute = await VariantAttributeModel.findOne({
        variant_id: updateData.variant_id,
        attribute_name: updateData.attribute_name,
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
      { path: "attribute_name", select: "name" },
      { path: "attribute_value", select: "item_name" },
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
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant attribute ID format");
    }

    // Connect to database
    await connectToDatabase();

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
