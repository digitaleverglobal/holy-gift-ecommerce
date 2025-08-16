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
  createProductVariantSchema,
  paginationSchema,
} from "@/features/admin/products/validation/productVariant.validation";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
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
      const [
        totalVariants,
        lowStockVariants,
        outOfStockVariants,
        variantsOnSale,
      ] = await Promise.all([
        ProductVariantModel.countDocuments(),
        ProductVariantModel.countDocuments({ stock: { $lte: 10, $gt: 0 } }),
        ProductVariantModel.countDocuments({ stock: 0 }),
        ProductVariantModel.countDocuments({
          special_price: { $exists: true, $ne: null },
        }),
      ]);

      const summaryData = {
        total_variants: totalVariants,
        low_stock_variants: lowStockVariants,
        out_of_stock_variants: outOfStockVariants,
        variants_on_sale: variantsOnSale,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const product_id = searchParams.get("product_id");
    const min_price = searchParams.get("min_price");
    const max_price = searchParams.get("max_price");
    const min_stock = searchParams.get("min_stock");
    const max_stock = searchParams.get("max_stock");
    const has_sale = searchParams.get("has_sale");

    // Build filter object
    const filter: any = {};

    // Filter by product
    if (product_id) {
      filter.product_id = product_id;
    }

    // Filter by price range
    if (min_price || max_price) {
      filter.regular_price = {};
      if (min_price) filter.regular_price.$gte = parseFloat(min_price);
      if (max_price) filter.regular_price.$lte = parseFloat(max_price);
    }

    // Filter by stock range
    if (min_stock || max_stock) {
      filter.stock = {};
      if (min_stock) filter.stock.$gte = parseInt(min_stock);
      if (max_stock) filter.stock.$lte = parseInt(max_stock);
    }

    // Filter by sale status
    if (has_sale === "true") {
      filter.special_price = { $exists: true, $ne: null };
    } else if (has_sale === "false") {
      filter.$or = [
        { special_price: { $exists: false } },
        { special_price: null },
      ];
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch variants with pagination and populate product
    const [variants, total] = await Promise.all([
      ProductVariantModel.find(filter)
        .populate("product_id", "title category_id brand")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductVariantModel.countDocuments(filter),
    ]);

    const response = {
      variants,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        product_id: product_id || null,
        min_price: min_price || null,
        max_price: max_price || null,
        min_stock: min_stock || null,
        max_stock: max_stock || null,
        has_sale: has_sale || null,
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
    const variantData = await validateRequestBody(
      request,
      createProductVariantSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if product exists
    const product = await ProductModel.findById(variantData.product_id);
    if (!product) {
      throw new BadRequestError("Product not found");
    }

    // Check if SKU already exists
    const existingVariant = await ProductVariantModel.findOne({
      SKU: variantData.SKU,
    });

    if (existingVariant) {
      throw new BadRequestError("SKU already exists");
    }

    // Create variant using Mongoose model
    const variant = new ProductVariantModel(variantData);
    await variant.save();

    // Populate product before returning
    await variant.populate("product_id", "title category_id brand");

    return createSuccessResponse(variant.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
