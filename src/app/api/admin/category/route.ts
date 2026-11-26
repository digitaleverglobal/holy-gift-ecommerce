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
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { CategoryValidation } from "@/features/admin/categories/validation/categoryValidation";
import { revalidatePath } from "next/cache";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { uploadToSpaces } from "@/lib/uploadToCloud";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({ categories: [] });
    }

    // Connect to database
    await connectToDatabase();

    // Fetch all categories without nesting or pagination
    const categories = await CategoryModel.find({})
      .sort({ createdAt: -1 })
      .lean();

    // Get product count for each category using aggregation
    const productCounts = await ProductModel.aggregate([
      {
        $group: {
          _id: "$category_id",
          count: { $sum: 1 },
        },
      },
    ]);

    // Create a map of category ID to product count
    const countMap: Record<string, number> = {};
    productCounts.forEach((item) => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    // Add product count to each category
    const categoriesWithCount = categories.map((category: any) => {
      const categoryIdString = category._id.toString();
      const productCount = countMap[categoryIdString] || 0;
      return {
        ...category,
        productCount,
      };
    });

    return createSuccessResponse({ categories: categoriesWithCount });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.CATEGORY.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract image file
    const imageFile = formData.get("image_file") as File | null;

    // Remove image file from formData and build category data object
    if (imageFile) {
      formData.delete("image_file");
    }

    // Extract banner image file (hero banner for /categories/[slug])
    const bannerImageFile = formData.get("banner_image_file") as File | null;
    if (bannerImageFile) {
      formData.delete("banner_image_file");
    }

    // Build category data from remaining form fields
    const categoryData: any = {};
    formData.forEach((value, key) => {
      categoryData[key] = value;
    });

    // Connect to database
    await connectToDatabase();
    const isExist = await CategoryModel.findOne({
      title: categoryData.title,
      slug: categoryData.slug,
    });
    if (isExist) {
      throw new AlreadyExistsError("Category already exists");
    }

    // Upload image to DigitalOcean Spaces if provided
    if (imageFile) {
      const uploadResult = await uploadToSpaces({
        file: imageFile,
        folderName: "categories",
      });

      if (!uploadResult.success) {
        throw new BadRequestError(
          `Failed to upload image: ${uploadResult.error}`
        );
      }

      // Store relative path in database
      categoryData.image_url = uploadResult.relativePath;
    }

    // Upload banner image if provided
    if (bannerImageFile && bannerImageFile.size > 0) {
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

    // Create category using Mongoose model
    const newCategory = new CategoryModel(categoryData);
    await newCategory.save();
    // Revalidate the path to update the cache
    revalidatePath("/admin/product-management/categories");
    return createSuccessResponse(newCategory.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
