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
import { validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/admin/products/validation/variantAttribute.validation";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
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
      throw new BadRequestError("Invalid variant ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if variant exists
    const variant = await ProductVariantModel.findById(id);
    if (!variant) {
      throw new NotFoundError("Product variant not found");
    }

    // Get query parameters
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
      : { created_at: -1 };

    // Fetch attributes for this variant
    const [attributes, total] = await Promise.all([
      VariantAttributeModel.find({ variant_id: id })
        .populate("attribute_name", "name")
        .populate("attribute_value", "item_name")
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
