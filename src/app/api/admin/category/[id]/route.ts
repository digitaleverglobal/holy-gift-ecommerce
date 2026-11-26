import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AlreadyExistsError,
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { CategoryValidation } from "@/features/admin/categories/validation/categoryValidation";
import { revalidatePath } from "next/cache";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
    }

    const categoryId = params.id;

    const admin = await CategoryModel.findById(categoryId);

    if (!admin) {
      throw new NotFoundError("Admin not found");
    }
    revalidatePath("/admin/product-management/categories");
    return createSuccessResponse(admin.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const denied = await permissionGate([PERMISSIONS.CATEGORY.VIEW]);
  if (denied) return denied;

  try {
    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
    }

    // Check if the category exists
    const existingCategory = await CategoryModel.findById(params.id);
    if (!existingCategory) {
      throw new NotFoundError("Category not found");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract new image file
    const imageFile = formData.get("image_file") as File | null;
    const keepExistingImage = formData.get("keepExistingImage") === "true";

    // Banner image fields (hero banner for /categories/[slug])
    const bannerImageFile = formData.get("banner_image_file") as File | null;
    const keepExistingBannerImage =
      formData.get("keepExistingBannerImage") === "true";

    // Remove image-related fields from formData
    formData.delete("image_file");
    formData.delete("keepExistingImage");
    formData.delete("banner_image_file");
    formData.delete("keepExistingBannerImage");

    // Build category data from remaining form fields
    const categoryData: any = {};
    formData.forEach((value, key) => {
      if (value !== undefined && value !== null && value !== "") {
        categoryData[key] = value;
      }
    });

    // Banner title/subtitle are always applied, including when cleared
    categoryData.banner_title = formData.get("banner_title") || "";
    categoryData.banner_subtitle = formData.get("banner_subtitle") || "";

    // If updating slug, check for uniqueness
    if (categoryData.slug && categoryData.slug !== existingCategory.slug) {
      const slugExists = await CategoryModel.findOne({
        slug: categoryData.slug,
      });
      if (slugExists) {
        throw new AlreadyExistsError("Category with this slug already exists");
      }
    }

    // Handle image updates
    if (!keepExistingImage && existingCategory.image_url) {
      // Delete old image from Spaces
      try {
        await deleteFromSpaces(existingCategory.image_url);
        console.log(
          `✅ Deleted old category image: ${existingCategory.image_url}`
        );
      } catch (error) {
        console.error(`❌ Failed to delete old image:`, error);
        // Continue even if delete fails
      }
      categoryData.image_url = "";
    }

    // Upload new image if provided
    if (imageFile) {
      // Delete old image first if exists
      if (existingCategory.image_url) {
        try {
          await deleteFromSpaces(existingCategory.image_url);
          console.log(
            `✅ Deleted old category image: ${existingCategory.image_url}`
          );
        } catch (error) {
          console.error(`❌ Failed to delete old image:`, error);
        }
      }

      // Upload new image
      const uploadResult = await uploadToSpaces({
        file: imageFile,
        folderName: "categories",
      });

      if (!uploadResult.success) {
        throw new BadRequestError(
          `Failed to upload image: ${uploadResult.error}`
        );
      }

      categoryData.image_url = uploadResult.relativePath;
    }

    // Handle banner image updates
    if (!keepExistingBannerImage && existingCategory.banner_image) {
      // Banner was removed — delete it from Spaces
      try {
        await deleteFromSpaces(existingCategory.banner_image);
        console.log(
          `✅ Deleted old category banner: ${existingCategory.banner_image}`
        );
      } catch (error) {
        console.error(`❌ Failed to delete old banner:`, error);
      }
      categoryData.banner_image = "";
    }

    // Upload new banner image if provided
    if (bannerImageFile && bannerImageFile.size > 0) {
      // Delete the old banner first if it exists
      if (existingCategory.banner_image) {
        try {
          await deleteFromSpaces(existingCategory.banner_image);
          console.log(
            `✅ Deleted old category banner: ${existingCategory.banner_image}`
          );
        } catch (error) {
          console.error(`❌ Failed to delete old banner:`, error);
        }
      }

      const uploadResult = await uploadToSpaces({
        file: bannerImageFile,
        folderName: "categories/banners",
      });

      if (!uploadResult.success) {
        throw new BadRequestError(
          `Failed to upload banner image: ${uploadResult.error}`
        );
      }

      categoryData.banner_image = uploadResult.relativePath;
    }

    // Update fields
    Object.assign(existingCategory, categoryData);
    await existingCategory.save();
    revalidatePath("/admin/product-management/categories");
    return createSuccessResponse(existingCategory.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const denied = await permissionGate([PERMISSIONS.CATEGORY.VIEW]);
  if (denied) return denied;

  try {
    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({});
    }

    // Check if category exists
    const category = await CategoryModel.findById(params.id);
    if (!category) {
      throw new NotFoundError("Category not found.");
    }

    // Check if category has any children
    const hasChildren = await CategoryModel.exists({
      parent_category: category._id,
    });

    if (hasChildren) {
      throw new BadRequestError(
        "Cannot delete category with child categories. Please delete or reassign its children first."
      );
    }

    // Delete image from DigitalOcean Spaces if exists
    if (category.image_url) {
      try {
        await deleteFromSpaces(category.image_url);
        console.log(`✅ Deleted category image: ${category.image_url}`);
      } catch (error) {
        console.error(`❌ Failed to delete category image:`, error);
        // Continue even if delete fails
      }
    }

    // Delete category from database
    await CategoryModel.findByIdAndDelete(params.id);
    revalidatePath("/admin/product-management/categories");
    return createSuccessResponse(
      { message: "Category deleted successfully", id: params.id },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
