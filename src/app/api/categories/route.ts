import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";

export async function GET(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get query parameters
    const searchParams = new URL(request.url).searchParams;
    const includeProductCount =
      searchParams.get("includeProductCount") === "true";

    // Fetch all categories
    const categories = await CategoryModel.find({}).sort({ title: 1 }).lean();

    // If product count is requested, calculate product count for each category
    let categoriesWithCount = categories;

    if (includeProductCount) {
      categoriesWithCount = await Promise.all(
        categories.map(async (category) => {
          const productCount = await ProductModel.countDocuments({
            category_id: category._id,
            status: "active", // Only count active products
          });

          return {
            ...category,
            productCount,
          };
        })
      );
    } else {
      // Add productCount as 0 for consistency
      categoriesWithCount = categories.map((category) => ({
        ...category,
        productCount: 0,
      }));
    }

    // Transform for client consumption
    const transformedCategories = categoriesWithCount.map((category: any) => ({
      _id: category._id,
      id: category._id.toString(),
      title: category.title,
      slug: category.slug,
      description: category.short_description || category.description || "",
      image_url: category.image_url || null,
      parent_category: category.parent_category || null,
      // Hero banner fields for /categories/[slug]
      banner_image: category.banner_image || null,
      banner_title: category.banner_title || null,
      banner_subtitle: category.banner_subtitle || null,
      productCount: category.productCount || 0,
    }));

    return createSuccessResponse({
      categories: transformedCategories,
      total: transformedCategories.length,
      meta: {
        fetched_at: new Date().toISOString(),
        include_product_count: includeProductCount,
      },
    });
  } catch (error) {
    console.error("Categories API Error:", error);
    return handleApiError(error);
  }
}
