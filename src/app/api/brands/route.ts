import { NextRequest, NextResponse } from "next/server";
import { sendResponse } from "@/utils/sendResponse";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status") || "active";
    const includeProducts = searchParams.get("include_products") === "true";

    // Build query for brands
    const brandQuery: any = {};
    if (status && status !== "all") {
      brandQuery.status = status;
    }

    const skip = (page - 1) * limit;

    // Get brands with pagination
    const [brandsData, totalBrands] = await Promise.all([
      BrandModel.find(brandQuery)
        .sort({ priority: 1, created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BrandModel.countDocuments(brandQuery),
    ]);

    let brands = brandsData.map((brand: any) => ({
      id: brand._id?.toString() || brand.id,
      title: brand.title,
      slug: brand.slug,
      translation: brand.translation,
      description: brand.description,
      image: brand.image,
      priority: brand.priority,
      status: brand.status,
      created_at: brand.created_at,
      updated_at: brand.updated_at,
      products: [], // Initialize empty products array
    }));

    // If includeProducts is true, fetch products for each brand
    if (includeProducts && brands.length > 0) {
      const brandIds = brands.map((brand) => brand.id);

      // Get products for all brands in a single query
      const products = await ProductModel.find({
        brand: { $in: brandIds },
        status: "active",
      })
        .populate("category_id", "title")
        .sort({ created_at: -1 })
        .lean();

      // Group products by brand
      const productsByBrand = products.reduce((acc: any, product: any) => {
        const brandId = product.brand?.toString();
        if (!acc[brandId]) {
          acc[brandId] = [];
        }

        acc[brandId].push({
          id: product._id?.toString(),
          title: product.title,
          slug: product.slug,
          images: product.images || [],
          regular_price: product.regular_price,
          special_price: product.special_price,
          category: product.category_id?.title || null,
          status: product.status,
          created_at: product.created_at,
        });

        return acc;
      }, {});

      // Assign products to their respective brands
      brands = brands.map((brand) => ({
        ...brand,
        products: productsByBrand[brand.id] || [],
        product_count: (productsByBrand[brand.id] || []).length,
      }));
    }

    const totalPages = Math.ceil(totalBrands / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    return NextResponse.json(
      sendResponse(true, "Brands retrieved successfully", {
        brands,
        pagination: {
          current_page: page,
          total_pages: totalPages,
          total_items: totalBrands,
          has_next_page: hasNextPage,
          has_previous_page: hasPreviousPage,
          limit,
        },
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Get brands error:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to retrieve brands", null),
      { status: 500 }
    );
  }
}
