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
import { validateSearchParams } from "@/utils/validation";
import {
  createProductVariantSchema,
  createBulkProductVariantsSchema,
  paginationSchema,
} from "@/features/admin/products/validation/productVariant.validation";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { StatusCodes } from "http-status-codes";
import { generateUniqueSKU } from "@/utils/skuGenerator";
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
        ProductVariantModel.countDocuments({ stock: { $lte: 10, $gt: 0 } }),
        ProductVariantModel.countDocuments({ stock: 0 }),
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
    const search = searchParams.get("search");
    // Opt-in escape hatch (e.g. campaign gift pickers) to also list
    // variants whose parent product is inactive.
    const includeInactive = searchParams.get("include_inactive") === "true";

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

    let variants, total;

    // If search parameter exists, use aggregation pipeline for complex search
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");

      // Build aggregation pipeline for search
      const aggregationPipeline = [
        // First lookup to get product details
        {
          $lookup: {
            from: "products",
            localField: "product_id",
            foreignField: "_id",
            as: "product_info",
          },
        },
        // Unwind the product_info array
        {
          $unwind: "$product_info",
        },
        // Match stage with original filters and search
        {
          $match: {
            ...filter,
            // only include variants whose parent product is active
            // (unless include_inactive is requested)
            ...(includeInactive ? {} : { "product_info.status": "active" }),
            $or: [
              { SKU: { $regex: searchRegex } },
              { "product_info.title": { $regex: searchRegex } },
              { "product_info.SKU": { $regex: searchRegex } },
            ],
          },
        },
        // Add product_id field back for compatibility
        {
          $addFields: {
            product_id: "$product_info",
          },
        },
        // Remove the temporary product_info field
        {
          $project: {
            product_info: 0,
          },
        },
      ];

      // Get total count for pagination
      const countPipeline = [...aggregationPipeline, { $count: "total" }];

      // Add sorting, skip, and limit to main pipeline
      const mainPipeline = [
        ...aggregationPipeline,
        { $sort: sortObj },
        { $skip: skip },
        { $limit: limit },
      ];

      const [variantResults, countResults] = await Promise.all([
        ProductVariantModel.aggregate(mainPipeline),
        ProductVariantModel.aggregate(countPipeline),
      ]);

      variants = variantResults;
      total = countResults.length > 0 ? countResults[0].total : 0;
    } else {
      // Regular query without search
      [variants, total] = await Promise.all([
        ProductVariantModel.find(filter)
          .populate("product_id", "title category_id brand SKU images status")
          .sort(sortObj)
          .skip(skip)
          .limit(limit)
          .lean(),
        ProductVariantModel.countDocuments(filter),
      ]);

      // Filter out variants whose parent product is inactive.
      // Collect product IDs from the returned variants and query ProductModel for active ones.
      try {
        const productIds = Array.from(
          new Set(
            variants
              .map((v: any) => {
                const pid =
                  v.product_id && v.product_id._id
                    ? v.product_id._id
                    : v.product_id;
                return pid ? String(pid) : null;
              })
              .filter(Boolean)
          )
        );

        if (productIds.length > 0) {
          const activeProducts = await ProductModel.find({
            _id: { $in: productIds },
            // include_inactive skips the active-only filter entirely
            ...(includeInactive ? {} : { status: "active" }),
          }).select("_id");

          const activeIdSet = new Set(
            activeProducts.map((p: any) => String(p._id))
          );

          variants = variants.filter((v: any) => {
            const pid =
              v.product_id && v.product_id._id
                ? String(v.product_id._id)
                : String(v.product_id);
            return activeIdSet.has(pid);
          });

          // Adjust total to reflect only active-product variants
          total = variants.length;
        }
      } catch (err) {
        console.error(
          "Error filtering variants by active product status:",
          err
        );
      }
    }

    // Enrich variants with attribute items
    const enrichedVariants = await Promise.all(
      variants.map(async (variant: any) => {
        // Get variant attributes
        const variantAttributes = await VariantAttributeModel.find({
          variant_id: variant._id,
        })
          .populate("attribute_item_id", "item_name")
          .lean();

        const attributeNames = variantAttributes
          .map((va: any) => va.attribute_item_id?.item_name)
          .filter(Boolean);

        return {
          ...variant,
          variant_attributes: attributeNames,
        };
      })
    );

    // Filter logic: Remove base variants if stock variants exist for the same product
    const productVariantCounts = new Map<
      string,
      { base: number; stock: number }
    >();

    enrichedVariants.forEach((variant: any) => {
      const productId = variant.product_id._id.toString();
      const counts = productVariantCounts.get(productId) || {
        base: 0,
        stock: 0,
      };

      if (variant.variant_type === "base") {
        counts.base++;
      } else {
        counts.stock++;
      }

      productVariantCounts.set(productId, counts);
    });

    // Filter out base variants if stock variants exist
    const filteredVariants = enrichedVariants.filter((variant: any) => {
      const productId = variant.product_id._id.toString();
      const counts = productVariantCounts.get(productId);

      // Keep the variant if:
      // 1. It's a stock variant, OR
      // 2. It's a base variant AND there are no stock variants for this product
      return variant.variant_type !== "base" || (counts && counts.stock === 0);
    });

    const response = {
      variants: filteredVariants,
      pagination: {
        page,
        limit,
        total: filteredVariants.length,
        totalPages: Math.ceil(filteredVariants.length / limit),
      },
      filters: {
        product_id: product_id || null,
        variant_type: variant_type || null,
        min_price: min_price || null,
        max_price: max_price || null,
        min_stock: min_stock || null,
        max_stock: max_stock || null,
        has_sale: has_sale || null,
        search: search || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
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

    // Connect to database
    await connectToDatabase();

    // Check if request is FormData (has files) or JSON
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      // Handle FormData for bulk variant creation with images
      const formData = await request.formData();
      const productId = formData.get("product_id") as string;

      if (!productId) {
        throw new BadRequestError("Product ID is required");
      }

      // Check if product exists
      const product = await ProductModel.findById(productId);
      if (!product) {
        throw new BadRequestError("Product not found");
      }

      // Parse variants from FormData
      const variantsMap = new Map<number, any>();

      formData.forEach((value, key) => {
        const match = key.match(/^variants\[(\d+)\]\[(.+)\]$/);
        if (match) {
          const variantIndex = parseInt(match[1]);
          const fieldPath = match[2];

          if (!variantsMap.has(variantIndex)) {
            variantsMap.set(variantIndex, {
              attributes: [],
              image_files: [],
              existing_images: [],
            });
          }

          const variant = variantsMap.get(variantIndex);

          // Handle nested attributes - fix the regex to match the actual fieldPath
          const attrMatch = fieldPath.match(/^attributes\]\[(\d+)\]\[(.+)$/);
          if (attrMatch) {
            const attrIndex = parseInt(attrMatch[1]);
            const attrField = attrMatch[2];

            while (variant.attributes.length <= attrIndex) {
              variant.attributes.push({});
            }

            variant.attributes[attrIndex][attrField] = value;
          }
          // Handle image files
          else if (
            fieldPath.startsWith("image_file_") &&
            value instanceof File
          ) {
            variant.image_files.push(value);
          }
          // Handle existing images
          else if (fieldPath.match(/^existing_images\[(\d+)\]$/)) {
            variant.existing_images.push(value);
          }
          // Handle regular fields
          else {
            if (
              fieldPath === "regular_price" ||
              fieldPath === "special_price" ||
              fieldPath === "stock" ||
              fieldPath === "unit_price" ||
              fieldPath === "shipping_weight"
            ) {
              variant[fieldPath] = value
                ? parseFloat(value as string)
                : undefined;
            } else {
              variant[fieldPath] = value;
            }
          }
        }
      });

      // Process and create variants
      const { uploadMultipleToSpaces } = await import("@/lib/uploadToCloud");
      const createdVariants: any[] = [];
      const createdAttributes: any[] = [];

      for (const [, variantData] of variantsMap) {
        // Upload images if any
        let imageUrls: string[] = [...(variantData.existing_images || [])];

        if (variantData.image_files && variantData.image_files.length > 0) {
          const uploadResults = await uploadMultipleToSpaces(
            variantData.image_files,
            "products/variants"
          );

          const failedUpload = uploadResults.find((result) => !result.success);
          if (failedUpload) {
            throw new BadRequestError(
              `Failed to upload images: ${failedUpload.error}`
            );
          }

          const newPaths = uploadResults
            .map((result) => result.relativePath)
            .filter((path): path is string => !!path);

          imageUrls = [...imageUrls, ...newPaths];
        }

        // Generate unique SKU
        const generatedSKU = await generateUniqueSKU("variant");

        // Create variant
        const variantToCreate = {
          product_id: productId,
          SKU: generatedSKU,
          regular_price: variantData.regular_price,
          special_price: variantData.special_price,
          stock: variantData.stock || 0,
          unit_price: variantData.unit_price || 0,
          product_unit: variantData.product_unit,
          variant_type: variantData.variant_type || "variant",
          image_url: imageUrls,
          barcode: variantData.barcode,
          shipping_weight: variantData.shipping_weight,
        };

        const createdVariant = await ProductVariantModel.create(
          variantToCreate
        );
        createdVariants.push(createdVariant);

        // Create variant attributes
        for (const attribute of variantData.attributes) {
          if (attribute.attribute_id && attribute.items) {
            try {
              const variantAttribute = await VariantAttributeModel.create({
                variant_id: createdVariant._id,
                attribute_id: attribute.attribute_id,
                attribute_item_id: attribute.items,
              });

              createdAttributes.push(variantAttribute);
            } catch (error: any) {
              if (error.code === 11000) {
                console.error("Duplicate key error details:", error.keyValue);
                throw new BadRequestError(
                  `Duplicate constraint violation: ${JSON.stringify(
                    error.keyValue
                  )}`
                );
              }
              throw error;
            }
          }
        }
      }

      // Populate the created variants
      for (const variant of createdVariants) {
        await variant.populate("product_id", "title category_id brand SKU");
      }

      const response = {
        message: `Successfully created ${createdVariants.length} variants with ${createdAttributes.length} attributes`,
        variants: createdVariants.map((v) => v.toJSON()),
        total_variants: createdVariants.length,
        total_attributes: createdAttributes.length,
      };

      return createSuccessResponse(
        response,
        StatusCodes.CREATED,
        "Successfully created variants"
      );
    }

    // Handle JSON request (existing logic)
    let body;
    try {
      const rawBody = await request.text();

      try {
        body = JSON.parse(rawBody);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        throw new BadRequestError("Invalid JSON format in request body");
      }
    } catch (textError) {
      console.error("Request text error:", textError);
      throw new BadRequestError("Unable to read request body");
    }

    // Check if this is a bulk variant creation request
    if (body.product_variants && Array.isArray(body.product_variants)) {
      // Bulk variant creation - validate the body we already parsed
      const bulkData = body; // Use the already parsed body

      // Validate the data manually since we can't use validateRequestBody again
      try {
        createBulkProductVariantsSchema.parse(bulkData);
      } catch (validationError: any) {
        console.error("Validation error:", validationError);
        throw new BadRequestError(
          `Invalid request body: ${validationError.message}`
        );
      }

      // Check if product exists
      const product = await ProductModel.findById(bulkData.product_id);
      if (!product) {
        throw new BadRequestError("Product not found");
      }

      const createdVariants: any[] = [];
      const createdAttributes: any[] = [];

      // Process each variant
      for (const variantData of bulkData.product_variants) {
        // Generate unique SKU for variant
        const generatedSKU = await generateUniqueSKU("variant");

        // Create variant
        const variantToCreate = {
          product_id: bulkData.product_id,
          SKU: generatedSKU,
          regular_price: variantData.regular_price,
          special_price: variantData.special_price,
          stock: variantData.stock || 0,
          unit_price: variantData.unit_price ?? 0,
          product_unit: variantData.product_unit || "piece",
          shipping_weight: variantData.shipping_weight,
          variant_type: variantData.variant_type || "variant",
          image_url: variantData.image_url || [],
          barcode: variantData.barcode,
        };

        console.log("Creating variant with data:", variantToCreate);

        const createdVariant = await ProductVariantModel.create(
          variantToCreate
        );
        console.log(
          "Created variant from DB:",
          JSON.stringify(createdVariant.toJSON(), null, 2)
        );
        createdVariants.push(createdVariant);

        // Create variant attributes
        for (const attribute of variantData.attributes) {
          try {
            const variantAttribute = await VariantAttributeModel.create({
              variant_id: createdVariant._id,
              attribute_id: attribute.attribute_id,
              attribute_item_id: attribute.items,
            });
            createdAttributes.push(variantAttribute);
          } catch (error: any) {
            if (error.code === 11000) {
              // MongoDB duplicate key error
              console.error("Duplicate key error details:", error.keyValue);
              throw new BadRequestError(
                `Duplicate constraint violation: ${JSON.stringify(
                  error.keyValue
                )}`
              );
            }
            throw error;
          }
        }
      }

      // Populate the created variants with product info
      for (const variant of createdVariants) {
        await variant.populate("product_id", "title category_id brand SKU");
      }

      const response = {
        message: `Successfully created ${createdVariants.length} variants with ${createdAttributes.length} attributes`,
        variants: createdVariants.map((v) => v.toJSON()),
        total_variants: createdVariants.length,
        total_attributes: createdAttributes.length,
      };

      return createSuccessResponse(
        response,
        StatusCodes.CREATED,
        "Successfully created variants"
      );
    } else {
      const singleVariantData = body;

      // Validate the data manually
      try {
        createProductVariantSchema.parse(singleVariantData);
      } catch (validationError: any) {
        console.error("Validation error:", validationError);
        throw new BadRequestError(
          `Invalid request body: ${validationError.message}`
        );
      }

      // Check if product exists
      const product = await ProductModel.findById(singleVariantData.product_id);
      if (!product) {
        throw new BadRequestError("Product not found");
      }

      // Auto-generate unique SKU (always generate new SKU for POST)
      const finalSKU = await generateUniqueSKU("variant");

      // For new variants (not base), set variant_type to "variant"
      if (
        !singleVariantData.variant_type ||
        singleVariantData.variant_type === "base"
      ) {
        // Check if this product already has a base variant
        const existingBaseVariant = await ProductVariantModel.findOne({
          product_id: singleVariantData.product_id,
          variant_type: "base",
        });

        if (existingBaseVariant && singleVariantData.variant_type === "base") {
          throw new BadRequestError("Product already has a base variant");
        }
      }

      // Create variant with auto-generated SKU
      const variantDataWithSKU = {
        ...singleVariantData,
        SKU: finalSKU,
        variant_type: singleVariantData.variant_type || "variant",
      };

      // Remove attribute fields from the data before saving
      const {
        color: _color,
        size: _size,
        attribute: _attribute,
        ...cleanVariantData
      } = variantDataWithSKU;

      // Create variant using Mongoose model
      const variant = new ProductVariantModel(cleanVariantData);
      await variant.save();

      // Populate product before returning
      await variant.populate("product_id", "title category_id brand SKU");

      return createSuccessResponse(
        variant.toJSON(),
        StatusCodes.CREATED,
        "Variant created successfully"
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
