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
  createProductSchema,
  paginationSchema,
} from "@/features/admin/products/validation/product.validation";
import { ensureModelsRegistered } from "@/database/models";
import { StatusCodes } from "http-status-codes";
import {
  generateUniqueProductSKU,
  generateBaseVariantSKU,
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

    // Ensure all models are registered
    const { ProductModel } = ensureModelsRegistered();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [
        totalProducts,
        activeProducts,
        inactiveProducts,
        landingProducts,
        comboProducts,
        recentProducts,
        lowStockProducts,
      ] = await Promise.all([
        ProductModel.countDocuments(),
        ProductModel.countDocuments({ status: "active" }),
        ProductModel.countDocuments({ status: "inactive" }),
        ProductModel.countDocuments({ is_landing: true }),
        ProductModel.countDocuments({ type: "combo" }),
        ProductModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        ProductModel.countDocuments({
          $expr: {
            $and: [
              { $ifNull: ["$special_price", 0] },
              { $lt: ["$special_price", "$regular_price"] },
            ],
          },
        }),
      ]);

      const summaryData = {
        total_products: totalProducts,
        active_products: activeProducts,
        inactive_products: inactiveProducts,
        landing_products: landingProducts,
        combo_products: comboProducts,
        recent_products: recentProducts,
        products_on_sale: lowStockProducts,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter and search parameters
    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const category_id = searchParams.get("category_id");
    const brand = searchParams.get("brand");
    const is_landing = searchParams.get("is_landing");
    const min_price = searchParams.get("min_price");
    const max_price = searchParams.get("max_price");

    // Build filter object
    const filter: any = {};

    // Search functionality
    if (search) {
      filter.$text = { $search: search };
    }

    // Filter by status
    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // Filter by type
    if (type && ["single", "combo"].includes(type)) {
      filter.type = type;
    }

    // Filter by category
    if (category_id) {
      filter.category_id = category_id;
    }

    // Filter by brand
    if (brand) {
      filter.brand = brand;
    }

    // Filter by landing page products
    if (is_landing === "true") {
      filter.is_landing = true;
    } else if (is_landing === "false") {
      filter.is_landing = false;
    }

    // Filter by price range
    if (min_price || max_price) {
      filter.regular_price = {};
      if (min_price) filter.regular_price.$gte = parseFloat(min_price);
      if (max_price) filter.regular_price.$lte = parseFloat(max_price);
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch products with pagination and populate references
    const [products, total] = await Promise.all([
      ProductModel.find(filter)
        .populate("category_id", "title")
        .populate("brand", "title")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductModel.countDocuments(filter),
    ]);

    const response = {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        status: status || null,
        type: type || null,
        category_id: category_id || null,
        brand: brand || null,
        is_landing: is_landing || null,
        min_price: min_price || null,
        max_price: max_price || null,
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
    const productData = await validateRequestBody(request, createProductSchema);

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { ProductModel, ProductVariantModel } = ensureModelsRegistered();

    // Auto-generate SKU if not provided
    let finalSKU = productData.SKU;
    if (!finalSKU) {
      finalSKU = await generateUniqueProductSKU(productData.title);
    } else {
      // Check if provided SKU already exists
      const existingProduct = await ProductModel.findOne({
        SKU: finalSKU,
      });

      if (existingProduct) {
        throw new BadRequestError("SKU already exists");
      }
    }

    // Check if slug already exists (if provided)
    if (productData.slug) {
      const existingSlug = await ProductModel.findOne({
        slug: productData.slug,
      });

      if (existingSlug) {
        throw new BadRequestError("Slug already exists");
      }
    }

    // Create product with auto-generated SKU
    const productDataWithSKU = {
      ...productData,
      SKU: finalSKU,
    };

    console.log("Creating product with SKU:", finalSKU);
    const createdProduct = await ProductModel.create(productDataWithSKU);
    console.log("Product created with ID:", createdProduct._id);

    // Automatically create a base variant for the product (both single and combo products)
    const baseVariantSKU = await generateBaseVariantSKU(finalSKU);
    console.log("Generated base variant SKU:", baseVariantSKU);
    
    const baseVariantData = {
      product_id: createdProduct._id,
      SKU: baseVariantSKU,
      regular_price: 0, // Base variant starts with 0 price
      special_price: 0, // Base variant starts with 0 special price
      unit_price: 0, // Base variant starts with 0 unit price
      stock: "0", // Base variant starts with 0 stock
      variant_type: "base",
      variant_wise_image: [], // Base variant starts with no images
      product_unit: "piece", // Default unit
      barcode: undefined, // No barcode initially
      shipping_weight: undefined, // No shipping weight initially
    };

    console.log("Creating base variant with data:", baseVariantData);
    
    // Create base variant
    const baseVariant = await ProductVariantModel.create(baseVariantData);
    console.log("Base variant created with ID:", baseVariant._id);

    const product = await createdProduct.populate([
      { path: "category_id", select: "title" },
      { path: "brand", select: "title" },
    ]);

    return createSuccessResponse(product.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
