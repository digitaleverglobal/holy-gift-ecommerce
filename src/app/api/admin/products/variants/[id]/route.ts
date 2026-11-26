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
import { updateProductVariantSchema } from "@/features/admin/products/validation/productVariant.validation";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ensureModelsRegistered } from "@/database/models";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return null data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find variant by ID with populated product
    const variant = await ProductVariantModel.findById(id)
      .populate("product_id", "title category_id brand")
      .lean();

    if (!variant) {
      throw new NotFoundError("Product variant not found");
    }

    return createSuccessResponse(variant);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant ID format");
    }

    // Check if request is FormData (has files) or JSON
    const contentType = request.headers.get("content-type") || "";
    let updateData: any;

    if (contentType.includes("multipart/form-data")) {
      // Handle FormData for image uploads
      const formData = await request.formData();

      // Extract image files
      const imageFiles: File[] = [];
      formData.forEach((value, key) => {
        if (key.startsWith("image_file_") && value instanceof File) {
          imageFiles.push(value);
        }
      });

      // Get existing images to keep
      const keepExistingImages = formData.get("keepExistingImages");
      let existingImages: string[] = [];
      if (keepExistingImages) {
        try {
          existingImages = JSON.parse(keepExistingImages as string);
        } catch {
          existingImages = [];
        }
      }

      // Build update data from formData
      updateData = {};
      formData.forEach((value, key) => {
        if (!key.startsWith("image_file_") && key !== "keepExistingImages") {
          if (
            key === "regular_price" ||
            key === "special_price" ||
            key === "stock" ||
            key === "unit_price" ||
            key === "shipping_weight"
          ) {
            updateData[key] = value ? parseFloat(value as string) : undefined;
          } else {
            updateData[key] = value;
          }
        }
      });

      // Upload new images if any
      if (imageFiles.length > 0) {
        const { uploadMultipleToSpaces } = await import("@/lib/uploadToCloud");
        const uploadResults = await uploadMultipleToSpaces(
          imageFiles,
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

        updateData.image_url = [...existingImages, ...newPaths];
      } else {
        updateData.image_url = existingImages;
      }
    } else {
      // Handle JSON request
      updateData = await validateRequestBody(
        request,
        updateProductVariantSchema
      );
    }

    // Connect to database
    await connectToDatabase();

    // Check if SKU is being updated and already exists
    if (updateData.SKU) {
      const existingVariant = await ProductVariantModel.findOne({
        SKU: updateData.SKU,
        _id: { $ne: id },
      });

      if (existingVariant) {
        throw new BadRequestError("SKU already exists");
      }
    }

    // Update variant
    const variant = await ProductVariantModel.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).populate("product_id", "title category_id brand");

    if (!variant) {
      throw new NotFoundError("Product variant not found");
    }

    return createSuccessResponse(variant.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.EDIT, PERMISSIONS.PRODUCT.DELETE]);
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel } = ensureModelsRegistered();

    // Start a session for transaction
    const session_db = await mongoose.startSession();

    try {
      await session_db.withTransaction(async () => {
        // First, delete all variant attributes associated with this variant
        await VariantAttributeModel.deleteMany({
          variant_id: id,
        }).session(session_db);

        // Then delete the variant
        const variant = await ProductVariantModel.findByIdAndDelete(id).session(
          session_db
        );

        if (!variant) {
          throw new NotFoundError("Product variant not found");
        }
      });

      return createSuccessResponse({
        message:
          "Product variant and all associated attributes deleted successfully",
      });
    } finally {
      await session_db.endSession();
    }
  } catch (error) {
    return handleApiError(error);
  }
}
