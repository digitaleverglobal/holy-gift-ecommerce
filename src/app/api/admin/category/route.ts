import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { CategoryValidation } from "@/features/admin/categories/validation/categoryValidation";
import { revalidatePath } from "next/cache";
import { ProductModel } from "@/features/admin/products/schema/product.schema";

export async function GET(request: NextRequest) {
  try {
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
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // Validate request body
    const categoryData = await validateRequestBody(
      request,
      CategoryValidation.categoryValidationSchema
    );
    // Connect to database
    await connectToDatabase();
    const isExist = await CategoryModel.findOne({
      title: categoryData.title,
      slug: categoryData.slug,
    });
    if (isExist) {
      throw new AlreadyExistsError("Category already exists");
    }

    // Create user using Mongoose model
    const newCategory = new CategoryModel(categoryData);
    await newCategory.save();
    // Revalidate the path to update the cache
    revalidatePath("/admin/product-management/categories");
    return createSuccessResponse(newCategory.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
