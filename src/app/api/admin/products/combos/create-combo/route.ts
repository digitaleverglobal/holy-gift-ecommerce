import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { createComboProductSchema } from "@/features/admin/products/validation/productCombo.validation";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import { StatusCodes } from "http-status-codes";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";
import {
  generateUniqueProductSKU,
  generateBaseVariantSKU,
} from "@/utils/skuGenerator";
import { getServerAuthSession } from "@/lib/authOptions";

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const comboData = await validateRequestBody(
      request,
      createComboProductSchema
    );

    // Connect to database
    await connectToDatabase();

    // Auto-generate SKU if not provided
    let finalSKU = comboData.SKU;
    if (!finalSKU) {
      finalSKU = await generateUniqueProductSKU(comboData.title);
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
    if (comboData.slug) {
      const existingSlug = await ProductModel.findOne({
        slug: comboData.slug,
      });

      if (existingSlug) {
        throw new BadRequestError("Slug already exists");
      }
    }

    // Validate that all combo items exist
    for (const item of comboData.combo_items) {
      const product = await ProductModel.findById(item.product_id);
      if (!product) {
        throw new BadRequestError(
          `Product with ID ${item.product_id} not found`
        );
      }
    }

    // Create combo product
    const comboProductData = {
      title: comboData.title,
      category_id: comboData.category_id,
      brand: comboData.brand,
      subtitle: comboData.subtitle,
      short_description: comboData.short_description,
      long_description: comboData.long_description,
      images: comboData.images || [],
      slug: comboData.slug,
      SKU: finalSKU,
      regular_price: comboData.regular_price,
      special_price: comboData.special_price,
      barcode: comboData.barcode,
      shipping_weight: comboData.shipping_weight,
      type: "combo",
      status: comboData.status || "active",
      is_landing: comboData.is_landing || false,
    };

    const createdComboProduct = await ProductModel.create(comboProductData);

    // Create base variant for the combo product
    const baseVariantSKU = await generateBaseVariantSKU(finalSKU);
    const baseVariantData = {
      product_id: createdComboProduct._id,
      SKU: baseVariantSKU,
      regular_price: comboData.regular_price,
      special_price: comboData.special_price,
      stock: "0",
      varient_type: "base",
    };

    await ProductVariantModel.create(baseVariantData);

    // Create combo items
    const comboItems = [];
    for (const item of comboData.combo_items) {
      const comboItem = await ProductComboModel.create({
        combo_product_id: createdComboProduct._id,
        product_id: item.product_id,
      });
      comboItems.push(comboItem);
    }

    // Populate the combo product with references
    const populatedComboProduct = await createdComboProduct.populate([
      { path: "category_id", model: CategoryModel, select: "title" },
      { path: "brand", model: BrandModel, select: "title" },
    ]);

    const response = {
      combo_product: populatedComboProduct.toJSON(),
      combo_items: comboItems,
    };

    return createSuccessResponse(
      response,
      "Product combo created successfully",
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
