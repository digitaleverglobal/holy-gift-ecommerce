import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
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
import { getServerAuthSession } from "@/lib/authOptions";
import { generateUniqueSKU } from "@/utils/skuGenerator";
import { uploadMultipleToSpaces } from "@/lib/uploadToCloud";

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.CREATE, PERMISSIONS.PRODUCT.EDIT]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract multiple image files
    const imageFiles: File[] = [];
    formData.forEach((value, key) => {
      if (key.startsWith("image_file_") && value instanceof File) {
        imageFiles.push(value);
      }
    });

    // Build combo data from form fields
    const comboData: any = {};
    formData.forEach((value, key) => {
      if (
        key !== "images" &&
        !key.startsWith("image_file_") &&
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        if (
          key === "regular_price" ||
          key === "special_price" ||
          key === "shipping_weight" ||
          key === "partial_payment_amount"
        ) {
          comboData[key] = parseFloat(value as string);
        } else if (key === "combo_items") {
          comboData[key] = JSON.parse(value as string);
        } else if (
          key === "is_add_to_cart" ||
          key === "free_delivery_eligible"
        ) {
          comboData[key] = value === "true";
        } else {
          comboData[key] = value;
        }
      }
    });

    console.log("Combo data being saved:", comboData);

    // Connect to database
    await connectToDatabase();

    // Upload images to Spaces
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
    if (!comboData.combo_items || comboData.combo_items.length === 0) {
      throw new BadRequestError("Combo items are required");
    }

    // Validate variants and get their product IDs
    for (const item of comboData.combo_items) {
      // combo_items now contain variant_id instead of product_id
      const variantId = item.product_id || item.variant_id;
      const variant =
        await ProductVariantModel.findById(variantId).populate("product_id");

      if (!variant) {
        throw new BadRequestError(`Variant with ID ${variantId} not found`);
      }

      // Store the actual product_id for reference
      item.actual_product_id = variant.product_id._id;
      item.variant_id = variant._id;
    }

    // Create combo product
    const comboProductData = {
      title: comboData.title,
      category_id: comboData.category_id,
      brand: comboData.brand,
      subtitle: comboData.subtitle,
      short_description: comboData.short_description,
      long_description: comboData.long_description,
      images: imageUrls,
      slug: comboData.slug,
      regular_price: comboData.regular_price,
      special_price: comboData.special_price,
      shipping_weight: comboData.shipping_weight,
      // Per-product delivery charge overrides (empty = inherit global)
      delivery_charge_inside_dhaka: comboData.delivery_charge_inside_dhaka ?? null,
      delivery_charge_outside_dhaka:
        comboData.delivery_charge_outside_dhaka ?? null,
      type: "combo",
      status: comboData.status || "active",
      payment_option: comboData.payment_option || "no-payment",
      partial_payment_amount: comboData.partial_payment_amount,
    };

    const createdComboProduct = await ProductModel.create(comboProductData);

    // Create base variant for the combo product
    const baseVariantSKU = await generateUniqueSKU("base");
    const baseVariantData = {
      product_id: createdComboProduct._id,
      SKU: baseVariantSKU,
      barcode: comboData.barcode,
      regular_price: comboData.regular_price,
      special_price: comboData.special_price,
      stock: 0,
      variant_type: "base",
      unit_price: comboData.regular_price,
      product_unit: "piece",
      shipping_weight: comboData.shipping_weight,
      image_url: imageUrls,
    };

    await ProductVariantModel.create(baseVariantData);

    // Create combo items with variant information
    const comboItems = [];
    for (const item of comboData.combo_items) {
      const comboItem = await ProductComboModel.create({
        combo_product_id: createdComboProduct._id,
        product_id: item.actual_product_id,
        variant_id: item.variant_id,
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
      StatusCodes.CREATED,
      "Product combo created successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
