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
  createBulkProductVariantsSchema,
  paginationSchema,
} from "@/features/admin/products/validation/productVariant.validation";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { StatusCodes } from "http-status-codes";
import {
  generateUniqueVariantSKU,
  generateColorSizeVariantSKU,
  generateSingleAttributeVariantSKU,
  generateVariantSKUFromAttributeItems,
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
        ProductVariantModel.countDocuments({ varient_type: "base" }),
        ProductVariantModel.countDocuments({ varient_type: "variant" }),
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
    const varient_type = searchParams.get("varient_type");
    const min_price = searchParams.get("min_price");
    const max_price = searchParams.get("max_price");
    const min_stock = searchParams.get("min_stock");
    const max_stock = searchParams.get("max_stock");
    const has_sale = searchParams.get("has_sale");
    const search = searchParams.get("search");

    // Build filter object
    const filter: any = {};

    // Filter by product
    if (product_id) {
      filter.product_id = product_id;
    }

    // Filter by variant type
    if (varient_type && ["base", "variant"].includes(varient_type)) {
      filter.varient_type = varient_type;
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
          .populate("product_id", "title category_id brand SKU images")
          .sort(sortObj)
          .skip(skip)
          .limit(limit)
          .lean(),
        ProductVariantModel.countDocuments(filter),
      ]);
    }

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
        variant_type: varient_type || null,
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
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Get the request body once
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
        // Generate SKU based on attributes
        const attributeItems = variantData.attributes.map(
          (attr: any) => attr.items
        );

        const generatedSKU = await generateVariantSKUFromAttributeItems(
          product.SKU,
          attributeItems
        );

        // Check if SKU already exists
        const existingVariant = await ProductVariantModel.findOne({
          SKU: generatedSKU,
        });
        if (existingVariant) {
          throw new BadRequestError(
            `Variant with SKU ${generatedSKU} already exists`
          );
        }

        // Create variant
        const variantToCreate = {
          product_id: bulkData.product_id,
          SKU: generatedSKU,
          regular_price: variantData.regular_price,
          special_price: variantData.special_price,
          stock: variantData.stock || "0",
          varient_type: variantData.varient_type || "variant",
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
      // Legacy single variant creation - we need to recreate the request for validation
      // Since we already consumed the body, we'll need to handle this differently
      // For now, let's create a new request-like object for validation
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

      // Auto-generate SKU if not provided
      let finalSKU = singleVariantData.SKU;
      if (!finalSKU) {
        // Generate SKU based on attributes provided
        if (singleVariantData.color && singleVariantData.size) {
          // Color and size variant (e.g., BLACK-256)
          finalSKU = await generateColorSizeVariantSKU(
            product.SKU,
            singleVariantData.color,
            singleVariantData.size
          );
        } else if (singleVariantData.color) {
          // Color only variant (e.g., BLACK)
          finalSKU = await generateSingleAttributeVariantSKU(
            product.SKU,
            singleVariantData.color
          );
        } else if (singleVariantData.size) {
          // Size only variant (e.g., 256)
          finalSKU = await generateSingleAttributeVariantSKU(
            product.SKU,
            singleVariantData.size
          );
        } else if (singleVariantData.attribute) {
          // Custom attribute variant
          finalSKU = await generateSingleAttributeVariantSKU(
            product.SKU,
            singleVariantData.attribute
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

      // For new variants (not base), set varient_type to "variant"
      if (
        !singleVariantData.varient_type ||
        singleVariantData.varient_type === "base"
      ) {
        // Check if this product already has a base variant
        const existingBaseVariant = await ProductVariantModel.findOne({
          product_id: singleVariantData.product_id,
          varient_type: "base",
        });

        if (existingBaseVariant && singleVariantData.varient_type === "base") {
          throw new BadRequestError("Product already has a base variant");
        }
      }

      // Create variant with auto-generated SKU
      const variantDataWithSKU = {
        ...singleVariantData,
        SKU: finalSKU,
        varient_type: singleVariantData.varient_type || "variant",
      };

      // Remove attribute fields from the data before saving
      const { color, size, attribute, ...cleanVariantData } =
        variantDataWithSKU;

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
