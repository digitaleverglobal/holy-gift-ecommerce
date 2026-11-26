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
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateProductSchema } from "@/features/admin/products/validation/product.validation";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ensureModelsRegistered } from "@/database/models";
import mongoose from "mongoose";
import { uploadMultipleToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find product by ID with populated references
    const product = await ProductModel.findById(id)
      .populate("category_id", "title")
      .populate("brand", "title")
      .populate("gift_product.product_id", "title images slug")
      .populate("gift_product.variant_ids", "SKU")
      .lean();

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    return createSuccessResponse(product);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.EDIT]);
  if (denied) return denied;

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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if product exists
    const existingProduct = await ProductModel.findById(id);
    if (!existingProduct) {
      throw new NotFoundError("Product not found");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract new image files
    const imageFiles: File[] = [];
    formData.forEach((value, key) => {
      if (key.startsWith("image_file_") && value instanceof File) {
        imageFiles.push(value);
      }
    });

    // Extract offer image file if present
    const offerImageFile = formData.get("offer_image_file");

    // Get existing images to keep (JSON stringified array)
    const keepExistingImagesStr = formData.get("keepExistingImages") as string;
    let keepExistingImages: string[] = [];
    if (keepExistingImagesStr) {
      try {
        keepExistingImages = JSON.parse(keepExistingImagesStr);
      } catch {
        keepExistingImages = [];
      }
    }

    // Remove image-related fields from formData
    imageFiles.forEach((_, index) => {
      formData.delete(`image_file_${index}`);
    });
    formData.delete("keepExistingImages");

    // Build update data from remaining fields
    const updateData: any = {};
    formData.forEach((value, key) => {
      // Skip images field
      if (key === "images") return;

      // Handle offer_products separately to allow null/undefined
      if (key === "offer_products") {
        try {
          const parsed = JSON.parse(value as string);
          // Check if it's null (user cleared the offer) or has required fields
          if (parsed === null) {
            updateData[key] = undefined; // Remove offer_products
          } else if (
            parsed &&
            parsed.title &&
            parsed.offer_type &&
            (parsed.offer_type === "free_delivery" || parsed.value) &&
            parsed.products
          ) {
            updateData[key] = parsed;
          }
        } catch {
          // If parsing fails, don't update offer_products
        }
        return;
      }

      // Per-product delivery charges — an empty string clears the override
      // (null = inherit the global charge).
      if (
        key === "delivery_charge_inside_dhaka" ||
        key === "delivery_charge_outside_dhaka"
      ) {
        if (value === undefined || value === null || value === "") {
          updateData[key] = null;
        } else if (!isNaN(parseFloat(value as string))) {
          updateData[key] = parseFloat(value as string);
        }
        return;
      }

      // Product gift — always applied (null when cleared so removing the
      // gift on edit works)
      if (key === "gift_product") {
        try {
          const parsedGift = JSON.parse(value as string);
          if (
            parsedGift &&
            parsedGift.product_id &&
            Array.isArray(parsedGift.variant_ids) &&
            parsedGift.variant_ids.length > 0
          ) {
            updateData.gift_product = {
              product_id: parsedGift.product_id,
              variant_ids: parsedGift.variant_ids,
              price: parseFloat(parsedGift.price) || 0,
              required_quantity:
                Math.max(1, parseInt(parsedGift.required_quantity, 10) || 1),
              gift_quantity:
                Math.max(1, parseInt(parsedGift.gift_quantity, 10) || 1),
            };
          } else {
            updateData.gift_product = null;
          }
        } catch {
          updateData.gift_product = null;
        }
        return;
      }

      // Skip empty values except for specific fields
      if (value === undefined || value === null || value === "") return;

      if (
        key === "regular_price" ||
        key === "special_price" ||
        key === "shipping_weight"
      ) {
        updateData[key] = parseFloat(value as string);
      } else if (key === "combo_items") {
        try {
          updateData[key] = JSON.parse(value as string);
        } catch {
          updateData[key] = [];
        }
      } else if (
        key === "is_add_to_cart" ||
        key === "free_delivery_eligible"
      ) {
        updateData[key] = value === "true";
      } else {
        updateData[key] = value;
      }
    });

    // Ensure all models are registered
    const { ProductVariantModel } = ensureModelsRegistered();

    // Check if SKU is being updated and already exists
    if (updateData.SKU) {
      const existingProduct = await ProductModel.findOne({
        SKU: updateData.SKU,
        _id: { $ne: id },
      });

      if (existingProduct) {
        throw new BadRequestError("SKU already exists");
      }
    }

    // Check if slug is being updated and already exists
    if (updateData.slug) {
      const existingSlug = await ProductModel.findOne({
        slug: updateData.slug,
        _id: { $ne: id },
      });

      if (existingSlug) {
        throw new BadRequestError("Slug already exists");
      }
    }

    // Handle image updates
    let finalImages: string[] = keepExistingImages;

    // Delete images that are not in keepExistingImages
    const oldImages = (existingProduct.images as string[]) || [];
    const imagesToDelete = oldImages.filter(
      (img: string) => !keepExistingImages.includes(img),
    );
    for (const imageUrl of imagesToDelete) {
      try {
        await deleteFromSpaces(imageUrl);
        console.log(`✅ Deleted old product image: ${imageUrl}`);
      } catch (error) {
        console.error(`❌ Failed to delete old image:`, error);
      }
    }

    // Upload new images if provided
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

      // Add new relative paths to existing images
      const newPaths = uploadResults
        .map((result) => result.relativePath)
        .filter((path): path is string => !!path);
      finalImages = [...finalImages, ...newPaths];
    }

    // Upload offer image if provided
    if (offerImageFile instanceof File) {
      const offerImageUpload = await uploadMultipleToSpaces(
        [offerImageFile],
        "offer-images",
      );

      if (offerImageUpload[0].success && offerImageUpload[0].relativePath) {
        // Add the uploaded image URL to the offer_products
        if (updateData.offer_products) {
          updateData.offer_products = {
            ...updateData.offer_products,
            offer_image: offerImageUpload[0].relativePath,
          };
        }
      } else {
        throw new BadRequestError(
          `Failed to upload offer image: ${offerImageUpload[0].error}`,
        );
      }
    }

    updateData.images = finalImages;

    // Update product
    const product = await ProductModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate([
      { path: "category_id", select: "title" },
      { path: "brand", select: "title" },
    ]);

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    // If images are being updated, also update the base variant's images
    if (updateData.images) {
      await ProductVariantModel.findOneAndUpdate(
        { product_id: id, variant_type: "base" },
        { image_url: updateData.images },
        { new: true },
      );
    }

    return createSuccessResponse(product.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.DELETE]);
  if (denied) return denied;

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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get product to access images before deletion
    const productToDelete = await ProductModel.findById(id);
    if (!productToDelete) {
      throw new NotFoundError("Product not found");
    }

    // Prevent deletion if product is part of a campaign
    if (productToDelete.is_campaigned_product) {
      throw new BadRequestError(
        "Cannot delete this product because it is currently part of a campaign",
      );
    }

    // Ensure all models are registered
    const {
      ProductVariantModel,
      VariantAttributeModel,
      ProductComboModel,
      PurchaseItemModel,
      StockAdjustmentItemModel,
    } = ensureModelsRegistered();

    // Start a session for transaction
    const session_db = await mongoose.startSession();

    try {
      await session_db.withTransaction(async () => {
        // First, find all variants associated with this product
        const variants = await ProductVariantModel.find({
          product_id: id,
        }).session(session_db);

        if (variants.length > 0) {
          // Get all variant IDs
          const variantIds = variants.map((variant) => variant._id);

          // Delete all variant attributes associated with these variants
          await VariantAttributeModel.deleteMany({
            variant_id: { $in: variantIds },
          }).session(session_db);

          // Delete all purchase items associated with these variants
          await PurchaseItemModel.deleteMany({
            product_variant_id: { $in: variantIds },
          }).session(session_db);

          // Delete all stock adjustment items associated with these variants
          await StockAdjustmentItemModel.deleteMany({
            product_variant_id: { $in: variantIds },
          }).session(session_db);

          // Delete all variants associated with this product
          await ProductVariantModel.deleteMany({
            product_id: id,
          }).session(session_db);
        }

        // Delete all combo relationships where this product is either the combo or included product
        await ProductComboModel.deleteMany({
          $or: [{ combo_product_id: id }, { product_id: id }],
        }).session(session_db);

        // Finally, delete the product
        const product =
          await ProductModel.findByIdAndDelete(id).session(session_db);

        if (!product) {
          throw new NotFoundError("Product not found");
        }
      });

      // Delete product images from Spaces after successful transaction
      if (productToDelete.images && productToDelete.images.length > 0) {
        for (const imageUrl of productToDelete.images) {
          try {
            await deleteFromSpaces(imageUrl);
            console.log(`✅ Deleted product image: ${imageUrl}`);
          } catch (error) {
            console.error(`❌ Failed to delete product image:`, error);
          }
        }
      }

      return createSuccessResponse({
        message: "Product and all associated data deleted successfully",
      });
    } finally {
      await session_db.endSession();
    }
  } catch (error) {
    return handleApiError(error);
  }
}
