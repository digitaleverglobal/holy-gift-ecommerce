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
import {
  generateUniqueVariantSKU,
  generateColorSizeVariantSKU,
  generateSingleAttributeVariantSKU,
} from "@/utils/skuGenerator";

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
        baseVariants,
        variantVariants,
        lowStockVariants,
        outOfStockVariants,
        variantsOnSale,
      ] = await Promise.all([
        ProductVariantModel.countDocuments(),
        ProductVariantModel.countDocuments({ variant_type: "base" }),
        ProductVariantModel.countDocuments({ variant_type: "variant" }),
        ProductVariantModel.countDocuments({ stock: { $lte: "10", $gt: "0" } }),
        ProductVariantModel.countDocuments({ stock: "0" }),
        ProductVariantModel.countDocuments({
          special_price: { $exists: true, $ne: null },
        }),
      ]);

      const summaryData = {
        total_variants: totalVariants,
        base_variants: baseVariants,
        variant_variants: variantVariants,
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
    const variant_type = searchParams.get("variant_type");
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

    // Filter by variant type
    if (variant_type && ["base", "variant"].includes(variant_type)) {
      filter.variant_type = variant_type;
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
      if (min_stock) filter.stock.$gte = min_stock;
      if (max_stock) filter.stock.$lte = max_stock;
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
        .populate("product_id", "title category_id brand SKU")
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
        variant_type: variant_type || null,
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

    // Auto-generate SKU if not provided
    let finalSKU = variantData.SKU;
    if (!finalSKU) {
      // Generate SKU based on attributes provided
      if (variantData.color && variantData.size) {
        // Color and size variant (e.g., BLACK-256)
        finalSKU = await generateColorSizeVariantSKU(
          product.SKU,
          variantData.color,
          variantData.size
        );
      } else if (variantData.color) {
        // Color only variant (e.g., BLACK)
        finalSKU = await generateSingleAttributeVariantSKU(
          product.SKU,
          variantData.color
        );
      } else if (variantData.size) {
        // Size only variant (e.g., 256)
        finalSKU = await generateSingleAttributeVariantSKU(
          product.SKU,
          variantData.size
        );
      } else if (variantData.attribute) {
        // Custom attribute variant
        finalSKU = await generateSingleAttributeVariantSKU(
          product.SKU,
          variantData.attribute
        );
      } else {
        // Generic variant with timestamp
        finalSKU = await generateUniqueVariantSKU(product.SKU);
      }
    } else {
      // Check if provided SKU already exists
      const existingVariant = await ProductVariantModel.findOne({
        SKU: finalSKU,
      });

      if (existingVariant) {
        throw new BadRequestError("SKU already exists");
      }
    }

    // For new variants (not base), set variant_type to "variant"
    if (!variantData.variant_type || variantData.variant_type === "base") {
      // Check if this product already has a base variant
      const existingBaseVariant = await ProductVariantModel.findOne({
        product_id: variantData.product_id,
        variant_type: "base",
      });

      if (existingBaseVariant && variantData.variant_type === "base") {
        throw new BadRequestError("Product already has a base variant");
      }
    }

    // Create variant with auto-generated SKU
    const variantDataWithSKU = {
      ...variantData,
      SKU: finalSKU,
      variant_type: variantData.variant_type || "variant",
    };

    // Remove attribute fields from the data before saving
    const { color, size, attribute, ...cleanVariantData } = variantDataWithSKU;

    // Create variant using Mongoose model
    const variant = new ProductVariantModel(cleanVariantData);
    await variant.save();

    // Populate product before returning
    await variant.populate("product_id", "title category_id brand SKU");

    return createSuccessResponse(variant.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
