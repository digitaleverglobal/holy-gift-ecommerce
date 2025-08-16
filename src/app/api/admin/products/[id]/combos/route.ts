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
import { paginationSchema } from "@/features/admin/products/validation/productCombo.validation";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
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

    // Check if product exists and is a combo product
    const product = await ProductModel.findById(id);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    if (product.type !== "combo") {
      throw new BadRequestError("Product is not a combo product");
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

    // Fetch combo items for this product
    const [comboItems, total] = await Promise.all([
      ProductComboModel.find({ combo_product_id: id })
        .populate("product_id", "title SKU regular_price special_price")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductComboModel.countDocuments({ combo_product_id: id }),
    ]);

    const response = {
      combo_product: {
        _id: product._id,
        title: product.title,
        SKU: product.SKU,
        type: product.type,
      },
      combo_items: comboItems,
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
