import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

// Import models
const ensureModelsRegistered = () => {
  // Product Models
  let ProductModel = mongoose.models.Product;
  if (!ProductModel) {
    const productSchema = require("@/features/admin/products/schema/product.schema");
    ProductModel = productSchema.default || productSchema.ProductModel;
  }

  // Product Variant Model
  let ProductVariantModel = mongoose.models.ProductVariant;
  if (!ProductVariantModel) {
    const variantSchema = require("@/features/admin/products/schema/productVariant.schema");
    ProductVariantModel =
      variantSchema.default || variantSchema.ProductVariantModel;
  }

  // Category Model
  let CategoryModel = mongoose.models.Category;
  if (!CategoryModel) {
    const categorySchema = require("@/features/admin/categories/schema/categorySchema");
    CategoryModel = categorySchema.default || categorySchema.CategoryModel;
  }

  // Brand Model
  let BrandModel = mongoose.models.Brand;
  if (!BrandModel) {
    const brandSchema = require("@/features/admin/brands/schema/brand.schema");
    BrandModel = brandSchema.default || brandSchema.BrandModel;
  }

  // Attribute Model
  let AttributeModel = mongoose.models.Attribute;
  if (!AttributeModel) {
    try {
      const attributeSchema = require("@/features/admin/attributes/schema/attribute.schema");
      AttributeModel =
        attributeSchema.default || attributeSchema.AttributeModel;
    } catch (e) {
      console.log("Attribute model not found");
    }
  }

  // Attribute Item Model
  let AttributeItemModel = mongoose.models.AttributeItem;
  if (!AttributeItemModel) {
    try {
      const attributeItemSchema = require("@/features/admin/attributes/schema/attributeItem.schema");
      AttributeItemModel =
        attributeItemSchema.default || attributeItemSchema.AttributeItemModel;
    } catch (e) {
      console.log("AttributeItem model not found");
    }
  }

  return {
    ProductModel,
    ProductVariantModel,
    CategoryModel,
    BrandModel,
    AttributeModel,
    AttributeItemModel,
  };
};

// Helper function to generate unique SKU
const generateUniqueSKU = async (
  ProductVariantModel: any,
  prefix: string = "PRD"
): Promise<string> => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  const sku = `${prefix}-${timestamp}-${random}`;

  // Check if SKU already exists
  const existing = await ProductVariantModel.findOne({ SKU: sku });
  if (existing) {
    // Recursively generate a new SKU if collision occurs
    return generateUniqueSKU(ProductVariantModel, prefix);
  }

  return sku;
};

// Helper function to create or get category
const getOrCreateCategory = async (
  CategoryModel: any,
  categoryTitle: string
): Promise<string> => {
  if (!categoryTitle || categoryTitle.trim() === "") {
    throw new BadRequestError("Category title is required");
  }

  // Generate slug from title
  const slug = categoryTitle
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();

  // Check if category exists by slug or title
  let category = await CategoryModel.findOne({
    $or: [
      { slug },
      { title: { $regex: new RegExp(`^${categoryTitle}$`, "i") } },
    ],
  });

  if (!category) {
    // Create new category
    category = await CategoryModel.create({
      title: categoryTitle,
      slug,
      short_description: `Auto-created category: ${categoryTitle}`,
    });
    console.log(`Created new category: ${categoryTitle}`);
  }

  return category._id.toString();
};

// Helper function to create or get brand
const getOrCreateBrand = async (
  BrandModel: any,
  brandTitle: string
): Promise<string | undefined> => {
  if (!brandTitle || brandTitle.trim() === "") {
    return undefined;
  }

  // Generate slug from title
  const slug = brandTitle
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();

  // Check if brand exists by slug or title
  let brand = await BrandModel.findOne({
    $or: [{ slug }, { title: { $regex: new RegExp(`^${brandTitle}$`, "i") } }],
  });

  if (!brand) {
    // Create new brand
    brand = await BrandModel.create({
      title: brandTitle,
      slug,
      status: "active",
    });
    console.log(`Created new brand: ${brandTitle}`);
  }

  return brand._id.toString();
};

// Helper function to create or get attribute
const getOrCreateAttribute = async (
  AttributeModel: any,
  attributeName: string
): Promise<string> => {
  if (!attributeName || attributeName.trim() === "") {
    throw new BadRequestError("Attribute name is required");
  }

  // Check if attribute exists (case-insensitive)
  let attribute = await AttributeModel.findOne({
    name: { $regex: new RegExp(`^${attributeName}$`, "i") },
  });

  if (!attribute) {
    // Create new attribute
    attribute = await AttributeModel.create({
      name: attributeName,
      status: "active",
    });
    console.log(`Created new attribute: ${attributeName}`);
  }

  return attribute._id.toString();
};

// Helper function to create or get attribute item
const getOrCreateAttributeItem = async (
  AttributeItemModel: any,
  attributeId: string,
  itemValue: string
): Promise<string> => {
  if (!itemValue || itemValue.trim() === "") {
    throw new BadRequestError("Attribute item value is required");
  }

  // Check if attribute item exists
  let attributeItem = await AttributeItemModel.findOne({
    attribute_id: attributeId,
    value: { $regex: new RegExp(`^${itemValue}$`, "i") },
  });

  if (!attributeItem) {
    // Create new attribute item
    attributeItem = await AttributeItemModel.create({
      attribute_id: attributeId,
      value: itemValue,
      status: "active",
    });
    console.log(`Created new attribute item: ${itemValue}`);
  }

  return attributeItem._id.toString();
};

// Parse variable attributes from string format
// Format: "Size:L,M,S|Color:Red,Green,Blue"
const parseVariableAttributes = async (
  AttributeModel: any,
  AttributeItemModel: any,
  variableAttributesString: string
): Promise<Array<{ attribute_id: string; items: string[] }>> => {
  if (!variableAttributesString || variableAttributesString.trim() === "") {
    return [];
  }

  const result: Array<{ attribute_id: string; items: string[] }> = [];

  // Split by pipe to get each attribute
  const attributePairs = variableAttributesString.split("|");

  for (const pair of attributePairs) {
    const [attributeName, itemsString] = pair.split(":");

    if (!attributeName || !itemsString) continue;

    const attributeId = await getOrCreateAttribute(
      AttributeModel,
      attributeName.trim()
    );

    const items: string[] = [];
    const itemValues = itemsString.split(",");

    for (const itemValue of itemValues) {
      if (itemValue.trim()) {
        const itemId = await getOrCreateAttributeItem(
          AttributeItemModel,
          attributeId,
          itemValue.trim()
        );
        items.push(itemId);
      }
    }

    if (items.length > 0) {
      result.push({ attribute_id: attributeId, items });
    }
  }

  return result;
};

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.SETTINGS.IMPORT, PERMISSIONS.SETTINGS.GENERAL]);
  if (denied) return denied;

  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Get request body
    const body = await request.json();
    const { products } = body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      throw new BadRequestError("No products provided for import");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const {
      ProductModel,
      ProductVariantModel,
      CategoryModel,
      BrandModel,
      AttributeModel,
      AttributeItemModel,
    } = ensureModelsRegistered();

    const results = {
      successful: [] as any[],
      failed: [] as any[],
      skipped: [] as any[],
      total: products.length,
    };

    // Process each product
    for (let i = 0; i < products.length; i++) {
      const productData = products[i];

      try {
        // Validate required fields
        if (!productData.title || productData.title.trim() === "") {
          throw new Error("Product title is required");
        }

        if (!productData.category) {
          throw new Error("Product category is required");
        }

        if (
          productData.salePrice === undefined ||
          productData.salePrice === null
        ) {
          throw new Error("Sale price is required");
        }

        if (!productData.type) {
          throw new Error("Product type is required");
        }

        // Generate slug
        const slug = productData.title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .trim();

        // Check if product already exists by title or slug
        const existingProduct = await ProductModel.findOne({
          $or: [
            { slug },
            { title: { $regex: new RegExp(`^${productData.title}$`, "i") } },
          ],
        });

        if (existingProduct) {
          // Product already exists, skip it
          results.skipped.push({
            row: i + 1,
            title: productData.title,
            reason: "Product with same title or slug already exists",
            existingProductId: existingProduct._id,
          });
          continue; // Skip to next product
        }

        // Get or create category
        const categoryId = await getOrCreateCategory(
          CategoryModel,
          productData.category
        );

        // Get or create brand (if provided)
        const brandId = productData.brand
          ? await getOrCreateBrand(BrandModel, productData.brand)
          : undefined;

        // Use the generated slug (no need to append timestamp since we checked for duplicates)
        const finalSlug = slug;

        // Generate barcode if not provided
        const barcode = productData.barcode || `BAR-${Date.now()}-${i}`;

        // Parse images (can be comma-separated URLs)
        const images = productData.imageLink
          ? productData.imageLink.split(",").map((url: string) => url.trim())
          : [];

        // Create product
        const newProduct = await ProductModel.create({
          title: productData.title,
          subtitle: productData.subtitle || undefined,
          category_id: categoryId,
          brand: brandId,
          short_description: productData.shortDescription || undefined,
          long_description: productData.description || undefined,
          images,
          slug: finalSlug,
          regular_price: productData.regularPrice || productData.salePrice,
          special_price:
            productData.salePrice <
            (productData.regularPrice || productData.salePrice)
              ? productData.salePrice
              : undefined,
          shipping_weight: productData.shippingWeight || undefined,
          type:
            productData.type.toLowerCase() === "variable" ? "single" : "single",
          status: "active",
        });

        // Generate unique SKU for base variant
        const baseSKU = await generateUniqueSKU(ProductVariantModel, "BASE");

        // Create base variant
        const baseVariantData = {
          product_id: newProduct._id,
          SKU: baseSKU,
          regular_price: productData.regularPrice || productData.salePrice,
          special_price:
            productData.salePrice <
            (productData.regularPrice || productData.salePrice)
              ? productData.salePrice
              : undefined,
          stock: productData.availableStock || 0,
          variant_type: "base",
          image_url: images,
          barcode,
          unit_price: productData.purchasePrice || productData.salePrice,
          product_unit: productData.productUnit || "piece",
          shipping_weight: productData.shippingWeight || undefined,
          rack_number: productData.rackNumber || undefined,
        };

        await ProductVariantModel.create(baseVariantData);

        // Handle variable attributes if product is variable type
        if (
          productData.type.toLowerCase() === "variable" &&
          productData.variableAttributes &&
          AttributeModel &&
          AttributeItemModel
        ) {
          try {
            const parsedAttributes = await parseVariableAttributes(
              AttributeModel,
              AttributeItemModel,
              productData.variableAttributes
            );

            if (parsedAttributes.length > 0) {
              // Create variant combinations
              const generateVariantCombinations = (
                attrs: typeof parsedAttributes,
                index = 0,
                current: any[] = []
              ): any[][] => {
                if (index === attrs.length) {
                  return [current];
                }

                const results: any[][] = [];
                const attr = attrs[index];

                for (const itemId of attr.items) {
                  results.push(
                    ...generateVariantCombinations(attrs, index + 1, [
                      ...current,
                      { attribute_id: attr.attribute_id, item_id: itemId },
                    ])
                  );
                }

                return results;
              };

              const combinations =
                generateVariantCombinations(parsedAttributes);

              // Create variants for each combination
              for (const combination of combinations) {
                const variantSKU = await generateUniqueSKU(
                  ProductVariantModel,
                  "VAR"
                );

                await ProductVariantModel.create({
                  product_id: newProduct._id,
                  SKU: variantSKU,
                  attributes: combination,
                  regular_price:
                    productData.regularPrice || productData.salePrice,
                  special_price:
                    productData.salePrice <
                    (productData.regularPrice || productData.salePrice)
                      ? productData.salePrice
                      : undefined,
                  stock: 0,
                  variant_type: "variant",
                  image_url: images,
                  barcode: `${barcode}-${combination
                    .map((c: any) => c.item_id.slice(-4))
                    .join("-")}`,
                  unit_price:
                    productData.purchasePrice || productData.salePrice,
                  product_unit: productData.productUnit || "piece",
                  shipping_weight: productData.shippingWeight || undefined,
                });
              }
            }
          } catch (attrError) {
            console.error("Error creating variable attributes:", attrError);
            // Continue without variable attributes
          }
        }

        results.successful.push({
          row: i + 1,
          title: productData.title,
          productId: newProduct._id,
        });
      } catch (error: any) {
        console.error(`Error importing product ${i + 1}:`, error);
        results.failed.push({
          row: i + 1,
          title: productData.title || "Unknown",
          error: error.message || "Unknown error",
        });
      }
    }

    return createSuccessResponse(
      results,
      StatusCodes.OK,
      `Import completed: ${results.successful.length} successful, ${results.failed.length} failed, ${results.skipped.length} skipped (duplicates)`
    );
  } catch (error) {
    return handleApiError(error);
  }
}
