import { connectToDatabase } from "@/database/db";
import {
  ProductModel,
  ProductVariantModel,
  OrderModel,
  OrderItemModel,
} from "@/database/models";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { NextRequest } from "next/server";
import mongoose from "mongoose";

interface ProductReport {
  _id: mongoose.Types.ObjectId;
  title: string;
  images: string[];
  available_quantity: number;
  order_quantity: number;
  regular_price: number;
  special_price?: number;
  total_amount: number;
  discount_amount: number;
  after_discount: number;
}

interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const url = new URL(request.url);
    const params = url.searchParams;

    const to = params.get("to");
    const from = params.get("from");
    const page = parseInt(params.get("page") || "1");
    const limit = parseInt(params.get("limit") || "10");
    const search = params.get("search") || ""; // Fixed: search should be string, not number
    const ref = params.get("ref") || "";

    console.log("Generating product report with params:", {
      to,
      from,
      page,
      limit,
      search,
      ref,
    });

    // Validate pagination params
    const currentPage = Math.max(1, page);
    const itemsPerPage = Math.max(1, Math.min(100, limit)); // Max 100 items per page
    const skip = (currentPage - 1) * itemsPerPage;

    // If no dates provided, use last 24 hours
    const defaultFrom =
      from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const defaultTo = to || new Date().toISOString();

    console.log("Date range:", defaultFrom, defaultTo);
    console.log("Search term:", search);
    console.log("Pagination:", { currentPage, itemsPerPage, skip });

    // Build match conditions for search
    const productMatchConditions: any[] = [];

    if (search.trim()) {
      productMatchConditions.push({
        $or: [
          { "product.title": { $regex: search, $options: "i" } },
          { "variant.SKU": { $regex: search, $options: "i" } },
        ],
      });
    }

    // Build an orders lookup pipeline that matches the order_id, date range
    // and optionally the order_status (`ref`). This ensures we only join
    // OrderItems whose parent Order satisfies the date/status filters.
    const orderLookupPipeline: any[] = [
      { $match: { $expr: { $eq: ["$_id", "$$orderId"] } } },
      {
        $match: {
          createdAt: { $gte: new Date(defaultFrom), $lte: new Date(defaultTo) },
        },
      },
    ];

    // If `ref` is provided and not 'all', filter by order_status.
    // If ref === 'all', we intentionally skip adding any order_status filter.
    if (ref && ref.toLowerCase() !== "all") {
      if (ref.includes(",")) {
        const statuses = ref.split(",").map((s) => s.trim());
        orderLookupPipeline.push({
          $match: { order_status: { $in: statuses } },
        });
      } else {
        orderLookupPipeline.push({ $match: { order_status: ref } });
      }
    }

    // First, get total count for pagination
    const totalCountPipeline: any[] = [
      // Lookup orders by order_id but pre-filtered by date and status
      {
        $lookup: {
          from: "orders",
          let: { orderId: "$order_id" },
          pipeline: orderLookupPipeline,
          as: "order",
        },
      },
      { $unwind: "$order" },
      // Lookup product variants
      {
        $lookup: {
          from: "productvariants",
          localField: "product_variant_id",
          foreignField: "_id",
          as: "variant",
        },
      },
      { $unwind: "$variant" },
      // Lookup products
      {
        $lookup: {
          from: "products",
          localField: "variant.product_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
    ];

    // Add search conditions if provided
    if (productMatchConditions.length > 0) {
      totalCountPipeline.push({
        $match: {
          $and: productMatchConditions,
        },
      });
    }

    // (order status is handled inside the order lookup pipeline)

    // Continue with grouping and counting
    totalCountPipeline.push(
      // Group by product to count unique products
      {
        $group: {
          _id: "$variant.product_id",
        },
      },
      {
        $count: "totalProducts",
      }
    );

    const countResult = await OrderItemModel.aggregate(totalCountPipeline);
    const totalItems = countResult[0]?.totalProducts || 0;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Main aggregation pipeline
    const mainPipeline: any[] = [
      // Lookup orders by order_id but pre-filtered by date and status
      {
        $lookup: {
          from: "orders",
          let: { orderId: "$order_id" },
          pipeline: orderLookupPipeline,
          as: "order",
        },
      },
      { $unwind: "$order" },
      // Lookup product variants
      {
        $lookup: {
          from: "productvariants",
          localField: "product_variant_id",
          foreignField: "_id",
          as: "variant",
        },
      },
      { $unwind: "$variant" },
      // Lookup products
      {
        $lookup: {
          from: "products",
          localField: "variant.product_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
    ];

    // Add search conditions to main pipeline
    if (productMatchConditions.length > 0) {
      mainPipeline.push({
        $match: {
          $and: productMatchConditions,
        },
      });
    }

    // (order status and date filters are handled inside the order lookup pipeline)

    // Continue with the rest of the pipeline
    mainPipeline.push(
      // Project needed fields including prices from product
      {
        $project: {
          product_id: "$variant.product_id",
          product_title: "$product.title",
          product_regular_price: "$product.regular_price",
          product_special_price: "$product.special_price",
          product_images: { $arrayElemAt: ["$product.images", 0] },
          order_quantity: "$quantity",
          unit_price: "$unit_price",
          subtotal: "$subtotal",
          discount_type: "$discount_type",
          discount_amount: "$discount_amount",
          grand_total: "$grand_total",
          available_stock: "$variant.stock",
          variant_sku: "$variant.SKU",
        },
      },
      // Group by product
      {
        $group: {
          _id: "$product_id",
          title: { $first: "$product_title" },
          regular_price: { $first: "$product_regular_price" },
          special_price: { $first: "$product_special_price" },
          images: { $first: "$product_images" },
          total_order_quantity: { $sum: "$order_quantity" },
          total_amount: { $sum: "$subtotal" },
          total_discount: { $sum: "$discount_amount" },
          total_after_discount: { $sum: "$grand_total" },
          available_quantity: {
            $first: "$available_stock",
          },
        },
      },
      // Lookup current product variant stock for accurate available quantity
      {
        $lookup: {
          from: "productvariants",
          let: { productId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$product_id", "$$productId"] },
                variant_type: "base",
              },
            },
            { $project: { stock: 1 } },
          ],
          as: "base_variant",
        },
      },
      {
        $unwind: { path: "$base_variant", preserveNullAndEmptyArrays: true },
      },
      {
        $addFields: {
          available_quantity: {
            $ifNull: ["$base_variant.stock", 0],
          },
        },
      },
      {
        $project: {
          _id: 1,
          title: 1,
          regular_price: 1,
          special_price: 1,
          images: 1,
          available_quantity: 1,
          order_quantity: "$total_order_quantity",
          amount: "$total_amount",
          discount: "$total_discount",
          after_discount: "$total_after_discount",
        },
      },
      // Sort by order quantity descending (default)
      { $sort: { order_quantity: -1 } },
      // Apply pagination (should be after sorting)
      { $skip: skip },
      { $limit: itemsPerPage }
    );

    console.log(
      "Main aggregation pipeline:",
      JSON.stringify(mainPipeline, null, 2)
    );

    const orderItemsWithProducts = await OrderItemModel.aggregate(mainPipeline);

    console.log(
      "Fetched",
      Array.isArray(orderItemsWithProducts) ? orderItemsWithProducts.length : 0,
      "products for report."
    );

    // Format response
    const reportData = orderItemsWithProducts.map((item) => ({
      _id: item._id,
      title: item.title,
      regular_price: item.regular_price,
      special_price: item.special_price,
      images: item.images ? [item.images] : [],
      available_quantity: item.available_quantity || 0,
      order_quantity: item.order_quantity || 0,
      amount: item.amount || 0,
      discount: item.discount || 0,
      after_discount: item.after_discount || 0,
    }));

    // Pagination metadata
    const pagination: PaginationMeta = {
      currentPage,
      totalPages,
      totalItems,
      itemsPerPage,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    };

    console.log("Report data sample:", reportData);
    return createSuccessResponse({
      data: reportData,
      pagination,
      date_range: {
        from: defaultFrom,
        to: defaultTo,
      },
      filters: {
        page: currentPage,
        limit: itemsPerPage,
        search: search || undefined,
        order_status: ref || undefined,
      },
    });
  } catch (error) {
    console.error("Error generating product report:", error);
    return handleApiError(error);
  }
}
