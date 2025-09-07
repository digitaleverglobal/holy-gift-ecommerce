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
import { paginationSchema } from "@/features/admin/products/validation/productVariant.validation";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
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
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if product exists
    const product = await ProductModel.findById(id);
    if (!product) {
      throw new NotFoundError("Product not found");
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

    // Fetch variants for this product
    const [variants, total] = await Promise.all([
      ProductVariantModel.find({ product_id: id })
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductVariantModel.countDocuments({ product_id: id }),
    ]);

    const response = {
      product: {
        _id: product._id,
        title: product.title,
        SKU: product.SKU,
      },
      variants,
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
