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
import { updateBrandSchema } from "@/features/admin/brands/validation/brand.validation";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";
import mongoose from "mongoose";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid brand ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find brand by ID
    const brand = await BrandModel.findById(id).lean();

    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    return createSuccessResponse(brand);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.BRANDS.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid brand ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if the brand exists
    const existingBrand = await BrandModel.findById(id);
    if (!existingBrand) {
      throw new NotFoundError("Brand not found");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract new image file
    const imageFile = formData.get("image_file") as File | null;
    const keepExistingImage = formData.get("keepExistingImage") === "true";

    // Remove image-related fields from formData
    formData.delete("image_file");
    formData.delete("keepExistingImage");

    // Build brand data from remaining form fields
    const updateData: any = {};
    formData.forEach((value, key) => {
      if (value !== undefined && value !== null && value !== "") {
        if (key === "priority") {
          updateData[key] = Number.parseInt(value as string);
        } else {
          updateData[key] = value;
        }
      }
    });

    // Check if title is being updated and already exists
    if (updateData.title) {
      const existingBrandTitle = await BrandModel.findOne({
        title: { $regex: new RegExp(`^${updateData.title}$`, "i") },
        _id: { $ne: id },
      });

      if (existingBrandTitle) {
        throw new BadRequestError("Brand title already exists");
      }
    }

    // Check if slug is being updated and already exists
    if (updateData.slug) {
      const existingSlug = await BrandModel.findOne({
        slug: updateData.slug,
        _id: { $ne: id },
      });

      if (existingSlug) {
        throw new BadRequestError(
          "Brand slug already exists. Please use a different slug."
        );
      }
    }

    // Handle image updates
    if (!keepExistingImage && existingBrand.image) {
      // Delete old image from Spaces
      try {
        await deleteFromSpaces(existingBrand.image);
        console.log(`✅ Deleted old brand image: ${existingBrand.image}`);
      } catch (error) {
        console.error(`❌ Failed to delete old image:`, error);
        // Continue even if delete fails
      }
      updateData.image = "";
    }

    // Upload new image if provided
    if (imageFile) {
      // Delete old image first if exists
      if (existingBrand.image) {
        try {
          await deleteFromSpaces(existingBrand.image);
          console.log(`✅ Deleted old brand image: ${existingBrand.image}`);
        } catch (error) {
          console.error(`❌ Failed to delete old image:`, error);
        }
      }

      // Upload new image
      const uploadResult = await uploadToSpaces({
        file: imageFile,
        folderName: "brands",
      });

      if (!uploadResult.success) {
        throw new BadRequestError(
          `Failed to upload image: ${uploadResult.error}`
        );
      }

      updateData.image = uploadResult.relativePath;
    }

    // Update brand
    const brand = await BrandModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    return createSuccessResponse(brand.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.BRANDS.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid brand ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if brand exists
    const brand = await BrandModel.findById(id);
    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    // Check if brand has any products
    const { ProductModel } = await import(
      "@/features/admin/products/schema/product.schema"
    );
    const productCount = await ProductModel.countDocuments({ brand: id });

    if (productCount > 0) {
      throw new BadRequestError(
        `Cannot delete brand. It has ${productCount} product${
          productCount > 1 ? "s" : ""
        } associated with it. Please remove or reassign the products first.`
      );
    }

    // Delete image from DigitalOcean Spaces if exists
    if (brand.image) {
      try {
        await deleteFromSpaces(brand.image);
        console.log(`✅ Deleted brand image: ${brand.image}`);
      } catch (error) {
        console.error(`❌ Failed to delete brand image:`, error);
        // Continue even if delete fails
      }
    }

    // Delete brand from database
    await BrandModel.findByIdAndDelete(id);

    return createSuccessResponse({ message: "Brand deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
