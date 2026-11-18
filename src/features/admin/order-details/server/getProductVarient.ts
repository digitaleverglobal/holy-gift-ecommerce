"use server";

import { connectToDatabase } from "@/database/db";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { banglaSearchPattern } from "@/lib/text/banglaSearch";

interface IProductVariantResponse {
  _id: string;
  product_id: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  image_url?: string[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
  variant_type: "base" | "variant";
  product?: {
    _id: string;
    title: string;
    description?: string;
    category?: string;
    brand?: string;
    images?: string[];
  };
  attributes?: Array<{
    _id: string;
    attribute_name: string;
    item_name: string;
  }>;
}

interface IGetProductVariantsParams {
  search?: string;
  limit?: number;
  page?: number;
}

interface IGetProductVariantsResponse {
  success: boolean;
  data?: IProductVariantResponse[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  error?: string;
}

/**
 * Fetches product variants with search and pagination
 * @param params - Search and pagination parameters
 * @returns Product variants with pagination info
 */
export const getProductVariants = async (
  params: IGetProductVariantsParams = {}
): Promise<IGetProductVariantsResponse> => {
  try {
    const { search = "", limit = 20, page = 1 } = params;

    await connectToDatabase();

    // Matches both encodings of য়/ড়/ঢ়/ো/ৌ and escapes regex characters:
    // Bangla titles typed with Avro/NFC never matched the stored spelling,
    // and a "(" in the search box made the aggregation throw.
    const searchPattern = banglaSearchPattern(search);

    // Build aggregation pipeline (no stock filtering)
    const pipeline: any[] = [
      // Lookup product details
      {
        $lookup: {
          from: "products",
          localField: "product_id",
          foreignField: "_id",
          as: "product",
          pipeline: [
            {
              $project: {
                title: 1,
                description: 1,
                category: 1,
                brand: 1,
                images: 1,
                short_description: 1,
                long_description: 1,
              },
            },
          ],
        },
      },

      // Unwind product (convert array to object)
      {
        $unwind: {
          path: "$product",
          preserveNullAndEmptyArrays: true,
        },
      },

      // Lookup variant attributes
      {
        $lookup: {
          from: "variantattributes",
          localField: "_id",
          foreignField: "variant_id",
          as: "variantAttributes",
          pipeline: [
            {
              $lookup: {
                from: "attributes",
                localField: "attribute_id",
                foreignField: "_id",
                as: "attribute",
              },
            },
            {
              $lookup: {
                from: "attributeitems",
                localField: "attribute_item_id",
                foreignField: "_id",
                as: "attributeItem",
              },
            },
            {
              $unwind: {
                path: "$attribute",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: "$attributeItem",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                _id: 1,
                attribute_name: "$attribute.attribute_name",
                item_name: "$attributeItem.item_name",
              },
            },
          ],
        },
      },

      // Search filter (after lookup so we can search product name)
      ...(searchPattern
        ? [
            {
              $match: {
                $or: [
                  { SKU: { $regex: searchPattern, $options: "i" } },
                  { "product.title": { $regex: searchPattern, $options: "i" } },
                  { barcode: { $regex: searchPattern, $options: "i" } },
                ],
              },
            },
          ]
        : []),

      // Sort by product name and SKU
      {
        $sort: {
          "product.title": 1,
          SKU: 1,
        },
      },
    ];

    // Get total count for pagination
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await ProductVariantModel.aggregate(countPipeline);
    const totalItems = countResult[0]?.total || 0;

    // Add pagination to main pipeline
    const skip = (page - 1) * limit;
    pipeline.push({ $skip: skip }, { $limit: limit });

    // Execute main query
    const variants = await ProductVariantModel.aggregate(pipeline);

    // Filter variants based on product variant count
    // If a product has more than 1 variant, exclude base variants
    // If a product has only 1 variant, show it regardless of type

    // First, group variants by product_id to count them
    const variantsByProduct = variants.reduce((acc, variant) => {
      const productId = variant.product_id.toString();
      if (!acc[productId]) {
        acc[productId] = [];
      }
      acc[productId].push(variant);
      return acc;
    }, {} as Record<string, any[]>);

    // Filter variants based on the count per product
    const filteredVariants = variants.filter((variant) => {
      const productId = variant.product_id.toString();
      const productVariants = variantsByProduct[productId];

      // If product has only 1 variant, include it
      if (productVariants.length === 1) {
        return true;
      }

      // If product has multiple variants, exclude base variants
      if (productVariants.length > 1) {
        return variant.variant_type !== "base";
      }

      return true;
    });

    // Calculate pagination info based on filtered results
    const totalPages = Math.ceil(totalItems / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    // Transform results to match interface
    const transformedVariants: IProductVariantResponse[] = filteredVariants.map(
      (variant) => ({
        _id: variant._id.toString(),
        product_id: variant.product_id.toString(),
        SKU: variant.SKU,
        regular_price: variant.regular_price,
        special_price: variant.special_price,
        stock: variant.stock,
        image_url: variant.image_url,
        barcode: variant.barcode,
        unit_price: variant.unit_price,
        product_unit: variant.product_unit,
        shipping_weight: variant.shipping_weight,
        variant_type: variant.variant_type,
        product: variant.product
          ? {
              _id: variant.product._id.toString(),
              title: variant.product.title,
              description: variant.product.description,
              category: variant.product.category,
              brand: variant.product.brand,
              images: variant.product.images,
            }
          : undefined,
        attributes: variant.variantAttributes || [],
      })
    );

    return {
      success: true,
      data: JSON.parse(JSON.stringify(transformedVariants)),
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        hasNext,
        hasPrev,
      },
    };
  } catch (error) {
    console.error("Error fetching product variants:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to fetch product variants",
    };
  }
};
