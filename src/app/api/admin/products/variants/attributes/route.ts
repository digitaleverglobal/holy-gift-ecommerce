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
  createVariantAttributeSchema,
  paginationSchema,
} from "@/features/admin/products/validation/variantAttribute.validation";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { StatusCodes } from "http-status-codes";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const [totalAttributes, uniqueVariants, uniqueAttributeNames] =
        await Promise.all([
          VariantAttributeModel.countDocuments(),
          VariantAttributeModel.distinct("variant_id"),
          VariantAttributeModel.distinct("attribute_name"),
        ]);

      const summaryData = {
        total_variant_attributes: totalAttributes,
        variants_with_attributes: uniqueVariants.length,
        unique_attribute_types: uniqueAttributeNames.length,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const variant_id = searchParams.get("variant_id");
    const attribute_name = searchParams.get("attribute_name");
    const attribute_value = searchParams.get("attribute_value");

    // Build filter object
    const filter: any = {};

    // Filter by variant
    if (variant_id) {
      filter.variant_id = variant_id;
    }

    // Filter by attribute name
    if (attribute_name) {
      filter.attribute_name = attribute_name;
    }

    // Filter by attribute value
    if (attribute_value) {
      filter.attribute_value = attribute_value;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch variant attributes with pagination and populate references
    const [variantAttributes, total] = await Promise.all([
      VariantAttributeModel.find(filter)
        .populate("variant_id", "SKU regular_price special_price variant_type")
        .populate("attribute_name", "name")
        .populate("attribute_value", "item_name")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      VariantAttributeModel.countDocuments(filter),
    ]);

    const response = {
      variant_attributes: variantAttributes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        variant_id: variant_id || null,
        attribute_name: attribute_name || null,
        attribute_value: attribute_value || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const variantAttributeData = await validateRequestBody(
      request,
      createVariantAttributeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if variant exists and is not a base variant
    const variant = await ProductVariantModel.findById(
      variantAttributeData.variant_id
    );
    if (!variant) {
      throw new BadRequestError("Product variant not found");
    }

    // Prevent adding attributes to base variants
    if (variant.variant_type === "base") {
      throw new BadRequestError(
        "Cannot add attributes to base variants. Create a new variant first."
      );
    }

    // Check if this variant already has this attribute
    const existingAttribute = await VariantAttributeModel.findOne({
      variant_id: variantAttributeData.variant_id,
      attribute_name: variantAttributeData.attribute_name,
    });

    if (existingAttribute) {
      throw new BadRequestError(
        "This variant already has this attribute assigned"
      );
    }

    // Create variant attribute using Mongoose model
    const variantAttribute = new VariantAttributeModel(variantAttributeData);
    await variantAttribute.save();

    // Populate references before returning
    await variantAttribute.populate([
      {
        path: "variant_id",
        select: "SKU regular_price special_price variant_type",
      },
      { path: "attribute_name", select: "name" },
      { path: "attribute_value", select: "item_name" },
    ]);

    return createSuccessResponse(
      variantAttribute.toJSON(),
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
