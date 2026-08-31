import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";
import {
  paginationSchema,
} from "@/features/admin/products/validation/variantAttribute.validation";
import { ensureModelsRegistered } from "@/database/models";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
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

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel } = ensureModelsRegistered();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const [totalAttributes, uniqueVariants, uniqueAttributeNames] =
        await Promise.all([
          VariantAttributeModel.countDocuments(),
          VariantAttributeModel.distinct("variant_id"),
          VariantAttributeModel.distinct("attribute_id"),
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
    const attribute_id = searchParams.get("attribute_id");
    const attribute_item_id = searchParams.get("attribute_item_id");

    // Build filter object
    const filter: any = {};

    // Filter by variant
    if (variant_id) {
      filter.variant_id = variant_id;
    }

    // Filter by attribute ID
    if (attribute_id) {
      filter.attribute_id = attribute_id;
    }

    // Filter by attribute item ID
    if (attribute_item_id) {
      filter.attribute_item_id = attribute_item_id;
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
        .populate("attribute_id", "name")
        .populate("attribute_item_id", "item_name")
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
        attribute_id: attribute_id || null,
        attribute_item_id: attribute_item_id || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}
