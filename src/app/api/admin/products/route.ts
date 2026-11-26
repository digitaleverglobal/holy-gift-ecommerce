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
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  createProductSchema,
  paginationSchema,
} from "@/features/admin/products/validation/product.validation";
import { ensureModelsRegistered } from "@/database/models";
import { StatusCodes } from "http-status-codes";
import { generateUniqueSKU } from "@/utils/skuGenerator";
import { uploadMultipleToSpaces } from "@/lib/uploadToCloud";

export async function GET(request: NextRequest) {
  try {
    console.log("GET /api/admin/products called");
    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { ProductModel } = ensureModelsRegistered();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      if (summary === "true") {
        const emptySummaryData = {
          total_products: 0,
          active_products: 0,
          inactive_products: 0,
          combo_products: 0,
          recent_products: 0,
          products_on_sale: 0,
        };
        return createSuccessResponse(emptySummaryData);
      }

      // Regular listing with empty pagination
      const { page, limit, sort, order } = validateSearchParams(
        searchParams,
        paginationSchema,
      );

      const emptyResponse = {
        products: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
        filters: {
          search: searchParams.get("search") || null,
          status: searchParams.get("status") || null,
          type: searchParams.get("type") || null,
          category_id: searchParams.get("category_id") || null,
          brand: searchParams.get("brand") || null,
          min_price: searchParams.get("min_price") || null,
          max_price: searchParams.get("max_price") || null,
        },
      };

      return createSuccessResponse(emptyResponse);
    }

    if (summary === "true") {
      // Return summary data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [
        totalProducts,
        activeProducts,
        inactiveProducts,
        comboProducts,
        recentProducts,
        lowStockProducts,
      ] = await Promise.all([
        ProductModel.countDocuments(),
        ProductModel.countDocuments({ status: "active" }),
        ProductModel.countDocuments({ status: "inactive" }),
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
        combo_products: comboProducts,
        recent_products: recentProducts,
        products_on_sale: lowStockProducts,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema,
    );

    // Get filter and search parameters
    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const category_id = searchParams.get("category_id");
    const brand = searchParams.get("brand");
    const min_price = searchParams.get("min_price");
    const max_price = searchParams.get("max_price");

    // Build filter object
    const filter: any = {};

    // Search functionality
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { short_description: { $regex: search, $options: "i" } },
        { long_description: { $regex: search, $options: "i" } },
      ];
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

    // Filter by price range
    // Priority: special_price if exists, otherwise regular_price
    if (min_price || max_price) {
      const priceConditions = [];

      if (min_price && max_price) {
        // Both min and max specified
        priceConditions.push({
          $or: [
            // Has special_price and it's within range
            {
              special_price: {
                $exists: true,
                $ne: null,
                $gte: parseFloat(min_price),
                $lte: parseFloat(max_price),
              },
            },
            // No special_price, check regular_price
            {
              $and: [
                {
                  $or: [
                    { special_price: { $exists: false } },
                    { special_price: null },
                  ],
                },
                {
                  regular_price: {
                    $gte: parseFloat(min_price),
                    $lte: parseFloat(max_price),
                  },
                },
              ],
            },
          ],
        });
      } else if (min_price) {
        // Only min price specified
        priceConditions.push({
          $or: [
            // Has special_price and it's >= min
            {
              special_price: {
                $exists: true,
                $ne: null,
                $gte: parseFloat(min_price),
              },
            },
            // No special_price, check regular_price >= min
            {
              $and: [
                {
                  $or: [
                    { special_price: { $exists: false } },
                    { special_price: null },
                  ],
                },
                { regular_price: { $gte: parseFloat(min_price) } },
              ],
            },
          ],
        });
      } else if (max_price) {
        // Only max price specified
        priceConditions.push({
          $or: [
            // Has special_price and it's <= max
            {
              special_price: {
                $exists: true,
                $ne: null,
                $lte: parseFloat(max_price),
              },
            },
            // No special_price, check regular_price <= max
            {
              $and: [
                {
                  $or: [
                    { special_price: { $exists: false } },
                    { special_price: null },
                  ],
                },
                { regular_price: { $lte: parseFloat(max_price) } },
              ],
            },
          ],
        });
      }

      if (priceConditions.length > 0) {
        filter.$and = filter.$and || [];
        filter.$and.push(...priceConditions);
      }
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
        .populate("category_id", "title slug")
        .populate("brand", "title")
        .populate("gift_product.product_id", "title images slug")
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
  const denied = await permissionGate([PERMISSIONS.PRODUCT.CREATE]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract image files
    const imageFiles: File[] = [];
    formData.forEach((value, key) => {
      if (key.startsWith("image_file_") && value instanceof File) {
        imageFiles.push(value);
      }
    });

    // Extract offer image file if present
    const offerImageFile = formData.get("offer_image_file");
    if (offerImageFile && offerImageFile instanceof File) {
      // Keep it for upload, will be handled separately
    }

    // Remove image files from formData and build product data
    imageFiles.forEach((_, index) => {
      formData.delete(`image_file_${index}`);
    });
    if (offerImageFile instanceof File) {
      formData.delete("offer_image_file");
    }

    // Build product data from remaining fields
    const productData: any = {};
    formData.forEach((value, key) => {
      if (
        key === "regular_price" ||
        key === "special_price" ||
        key === "shipping_weight" ||
        key === "partial_payment_amount"
      ) {
        productData[key] = value ? parseFloat(value as string) : undefined;
      } else if (
        key === "delivery_charge_inside_dhaka" ||
        key === "delivery_charge_outside_dhaka"
      ) {
        // Optional per-product delivery charge — empty means "inherit the
        // global charge", stored as null.
        productData[key] =
          value !== undefined &&
          value !== null &&
          String(value).trim() !== "" &&
          !isNaN(parseFloat(value as string))
            ? parseFloat(value as string)
            : null;
      } else if (key === "gift_product") {
        // Optional product gift (sent as a JSON string)
        try {
          const parsedGift = JSON.parse(value as string);
          if (
            parsedGift &&
            parsedGift.product_id &&
            Array.isArray(parsedGift.variant_ids) &&
            parsedGift.variant_ids.length > 0
          ) {
            productData.gift_product = {
              product_id: parsedGift.product_id,
              variant_ids: parsedGift.variant_ids,
              price: parseFloat(parsedGift.price) || 0,
              required_quantity:
                Math.max(1, parseInt(parsedGift.required_quantity, 10) || 1),
              gift_quantity:
                Math.max(1, parseInt(parsedGift.gift_quantity, 10) || 1),
            };
          }
        } catch {
          // Ignore malformed gift payloads
        }
      } else if (key === "combo_items") {
        // Parse JSON array for combo items
        try {
          productData[key] = JSON.parse(value as string);
        } catch {
          productData[key] = [];
        }
      } else if (key === "offer_products") {
        // Parse JSON object for offer products
        try {
          const parsed = JSON.parse(value as string);
          // Only include if it has the required fields
          if (
            parsed &&
            parsed.title &&
            parsed.offer_type &&
            parsed.value &&
            parsed.products
          ) {
            productData[key] = parsed;
          }
        } catch {
          productData[key] = undefined;
        }
      } else if (key === "is_add_to_cart" || key === "free_delivery_eligible") {
        productData[key] = value === "true";
      } else {
        productData[key] = value;
      }
    });

    console.log("Product data being saved:", productData);

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { ProductModel, ProductVariantModel } = ensureModelsRegistered();

    // Check if slug already exists (if provided)
    if (productData.slug) {
      const existingSlug = await ProductModel.findOne({
        slug: productData.slug,
      });

      if (existingSlug) {
        throw new BadRequestError("Slug already exists");
      }
    }

    // Upload images to DigitalOcean Spaces if provided
    let imageUrls: string[] = [];
    if (imageFiles.length > 0) {
      const uploadResults = await uploadMultipleToSpaces(
        imageFiles,
        "products",
      );

      // Check if any upload failed
      const failedUpload = uploadResults.find((result) => !result.success);
      if (failedUpload) {
        throw new BadRequestError(
          `Failed to upload images: ${failedUpload.error}`,
        );
      }

      // Store relative paths from successful uploads
      imageUrls = uploadResults
        .map((result) => result.relativePath)
        .filter((path): path is string => !!path);
    }

    // Upload offer image if provided
    if (offerImageFile instanceof File) {
      const offerImageUpload = await uploadMultipleToSpaces(
        [offerImageFile],
        "offer-images",
      );

      if (offerImageUpload[0].success && offerImageUpload[0].relativePath) {
        // Add the uploaded image URL to the offer_products
        if (productData.offer_products) {
          productData.offer_products = {
            ...productData.offer_products,
            offer_image: offerImageUpload[0].relativePath,
          };
        }
      } else {
        throw new BadRequestError(
          `Failed to upload offer image: ${offerImageUpload[0].error}`,
        );
      }
    }

    const productDataWithSKU = {
      ...productData,
      images: imageUrls,
    };
    const createdProduct = await ProductModel.create(productDataWithSKU);
    console.log(`createdProduct`, createdProduct);
    // Automatically create a base variant for the product (both single and combo products)
    const baseVariantSKU = await generateUniqueSKU("base");

    const baseVariantData = {
      product_id: createdProduct._id,
      SKU: baseVariantSKU,
      regular_price: createdProduct.regular_price,
      special_price: createdProduct.special_price,
      stock: 0,
      variant_type: "base",
      image_url: createdProduct.images || [],
      barcode: productData.barcode,
      unit_price: createdProduct.regular_price,
      product_unit: "piece",
      shipping_weight: createdProduct.shipping_weight,
    };

    // Create base variant
    await ProductVariantModel.create(baseVariantData);

    const product = await createdProduct.populate([
      { path: "category_id", select: "title" },
      { path: "brand", select: "title" },
    ]);

    return createSuccessResponse(
      product.toJSON(),
      StatusCodes.CREATED,
      "Product created successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
