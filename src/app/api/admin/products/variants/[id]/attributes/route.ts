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
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createVariantAttributeSchema,
  paginationSchema,
} from "@/features/admin/products/validation/variantAttribute.validation";
import { ensureModelsRegistered } from "@/database/models";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    // const session = await getServerAuthSession();
    // if (!session || !session.user) {
    //   throw new AuthorizationError("Unauthorized");
    // }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel, ProductVariantModel } =
      ensureModelsRegistered();

    // Check if variant exists
    const variant = await ProductVariantModel.findById(id);
    if (!variant) {
      throw new NotFoundError("Product variant not found");
    }

    // Get query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema,
    );

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch attributes for this variant
    const [attributes, total] = await Promise.all([
      VariantAttributeModel.find({ variant_id: id })
        .populate("attribute_id", "attribute_name")
        .populate("attribute_item_id", "item_name")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      VariantAttributeModel.countDocuments({ variant_id: id }),
    ]);

    const response = {
      variant: {
        _id: variant._id,
        SKU: variant.SKU,
        regular_price: variant.regular_price,
        special_price: variant.special_price,
      },
      attributes,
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

export async function POST(request: NextRequest, { params }: RouteParams) {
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
      throw new BadRequestError("Invalid variant ID format");
    }

    // Validate request body
    const attributeData = await validateRequestBody(
      request,
      createVariantAttributeSchema.omit({ variant_id: true }),
    );

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const {
      ProductVariantModel,
      VariantAttributeModel,
      AttributeModel,
      AttributeItemModel,
    } = ensureModelsRegistered();

    // Check if variant exists
    const variant = await ProductVariantModel.findById(id);
    if (!variant) {
      throw new NotFoundError("Product variant not found");
    }

    // Check if attribute exists
    const attribute = await AttributeModel.findById(attributeData.attribute_id);
    if (!attribute) {
      throw new BadRequestError("Attribute not found");
    }

    // Check if attribute item exists and belongs to the attribute
    const attributeItem = await AttributeItemModel.findOne({
      _id: attributeData.attribute_item_id,
      attribute_id: attributeData.attribute_id,
    });
    if (!attributeItem) {
      throw new BadRequestError(
        "Attribute item not found or doesn't belong to the specified attribute",
      );
    }

    // Check if this combination already exists
    const existingVariantAttribute = await VariantAttributeModel.findOne({
      variant_id: id,
      attribute_id: attributeData.attribute_id,
      attribute_item_id: attributeData.attribute_item_id,
    });

    if (existingVariantAttribute) {
      throw new BadRequestError(
        "This attribute combination already exists for this variant",
      );
    }

    // Create variant attribute
    const variantAttributeData = {
      variant_id: id,
      attribute_id: attributeData.attribute_id,
      attribute_item_id: attributeData.attribute_item_id,
    };

    const createdVariantAttribute =
      await VariantAttributeModel.create(variantAttributeData);

    // Populate references before returning
    await createdVariantAttribute.populate([
      { path: "attribute_id", select: "attribute_name" },
      { path: "attribute_item_id", select: "item_name" },
    ]);

    return createSuccessResponse(
      createdVariantAttribute.toJSON(),
      StatusCodes.CREATED,
      "Variant attribute created successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
