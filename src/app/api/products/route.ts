import { connectToDatabase } from "@/database/db";
import { ensureModelsRegistered } from "@/database/models";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateSearchParams } from "@/utils/validation";
import { NextRequest } from "next/server";
import { paginationSchema } from "@/features/admin/products/validation/product.validation";

export async function GET(request: NextRequest) {
  try {
    console.log("GET /api/admin/products called nowwwwwwwwwwwww");
    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { ProductModel, ProductVariantModel } = ensureModelsRegistered();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [
        totalProducts,
        activeProducts,
        inactiveProducts,
        comboProducts,
        recentProducts,
        lowStockProducts,
      ] = await Promise.all([
        ProductModel.countDocuments(),
        ProductModel.countDocuments({ status: "active" }),
        ProductModel.countDocuments({ status: "inactive" }),
        ProductModel.countDocuments({ type: "combo" }),
        ProductModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        ProductModel.countDocuments({
          $expr: {
            $and: [
              { $ifNull: ["$special_price", 0] },
              { $lt: ["$special_price", "$regular_price"] },
            ],
          },
        }),
      ]);

      const summaryData = {
        total_products: totalProducts,
        active_products: activeProducts,
        inactive_products: inactiveProducts,
        combo_products: comboProducts,
        recent_products: recentProducts,
        products_on_sale: lowStockProducts,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter and search parameters
    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const category_id = searchParams.get("category_id");
    const brand = searchParams.get("brand");
    const min_price = searchParams.get("min_price");
    const max_price = searchParams.get("max_price");

    // Build filter object
    const filter: any = {};

    // Search functionality
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { short_description: { $regex: search, $options: "i" } },
        { long_description: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by status
    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // Filter by type
    if (type && ["single", "combo"].includes(type)) {
      filter.type = type;
    }

    // Filter by category
    if (category_id) {
      filter.category_id = category_id;
    }

    // Filter by brand
    if (brand) {
      filter.brand = brand;
    }

    // Filter by price range
    // Priority: special_price if exists, otherwise regular_price
    if (min_price || max_price) {
      const priceConditions = [];

      if (min_price && max_price) {
        // Both min and max specified
        priceConditions.push({
          $or: [
            // Has special_price and it's within range
            {
              special_price: {
                $exists: true,
                $ne: null,
                $gte: parseFloat(min_price),
                $lte: parseFloat(max_price),
              },
            },
            // No special_price, check regular_price
            {
              $and: [
                {
                  $or: [
                    { special_price: { $exists: false } },
                    { special_price: null },
                  ],
                },
                {
                  regular_price: {
                    $gte: parseFloat(min_price),
                    $lte: parseFloat(max_price),
                  },
                },
              ],
            },
          ],
        });
      } else if (min_price) {
        // Only min price specified
        priceConditions.push({
          $or: [
            // Has special_price and it's >= min
            {
              special_price: {
                $exists: true,
                $ne: null,
                $gte: parseFloat(min_price),
              },
            },
            // No special_price, check regular_price >= min
            {
              $and: [
                {
                  $or: [
                    { special_price: { $exists: false } },
                    { special_price: null },
                  ],
                },
                { regular_price: { $gte: parseFloat(min_price) } },
              ],
            },
          ],
        });
      } else if (max_price) {
        // Only max price specified
        priceConditions.push({
          $or: [
            // Has special_price and it's <= max
            {
              special_price: {
                $exists: true,
                $ne: null,
                $lte: parseFloat(max_price),
              },
            },
            // No special_price, check regular_price <= max
            {
              $and: [
                {
                  $or: [
                    { special_price: { $exists: false } },
                    { special_price: null },
                  ],
                },
                { regular_price: { $lte: parseFloat(max_price) } },
              ],
            },
          ],
        });
      }

      if (priceConditions.length > 0) {
        filter.$and = filter.$and || [];
        filter.$and.push(...priceConditions);
      }
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch products with pagination and populate references
    const [products, total] = await Promise.all([
      ProductModel.find(filter)
        .populate("category_id", "title slug")
        .populate("brand", "title")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductModel.countDocuments(filter),
    ]);

    // If there are any variant-type product variants, prefer their prices
    // over the product-level prices. We fetch variants in a single query
    // and pick the first variant (sorted by creation) for each product.
    try {
      const productIds = products.map((p: any) => p._id).filter(Boolean);

      if (productIds.length > 0 && ProductVariantModel) {
        const variants = await ProductVariantModel.find({
          product_id: { $in: productIds },
          variant_type: "variant",
        })
          .sort({ created_at: -1 })
          .lean();

        const variantMap = new Map<string, any>();
        for (const v of variants) {
          const pid = v.product_id ? String(v.product_id) : undefined;
          if (!pid) continue;
          if (!variantMap.has(pid)) variantMap.set(pid, v);
        }

        for (const p of products) {
          const pid = p._id ? String(p._id) : undefined;
          if (!pid) continue;
          const chosen = variantMap.get(pid);
          if (chosen) {
            p.regular_price = chosen.regular_price;
            p.special_price = chosen.special_price ?? null;
          }
        }
      }
    } catch (err) {
      // Don't fail the entire request if variant lookup has an issue;
      // log and continue returning product-level prices.
      console.error("Variant price override failed:", err);
    }

    const response = {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        status: status || null,
        type: type || null,
        category_id: category_id || null,
        brand: brand || null,
        min_price: min_price || null,
        max_price: max_price || null,
      },
    };

    console.log("response:", response);

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}
