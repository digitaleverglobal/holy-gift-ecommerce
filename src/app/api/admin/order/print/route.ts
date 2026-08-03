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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface ProductReport {
  _id: mongoose.Types.ObjectId;
  title: string;
  sku: string;
  attributes: string;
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
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const url = new URL(request.url);
    const params = url.searchParams;

    const to = params.get("to");
    const from = params.get("from");
    const page = parseInt(params.get("page") || "1");
    const limit = parseInt(params.get("limit") || "10");
    const search = params.get("search") || "";
    const ref = params.get("ref") || "";

    // Additional filter params from the current URL filters
    const employee = params.get("employee") || "";
    const orderSource = params.get("orderSource") || "";
    const orderTag = params.get("orderTag") || "";
    const paymentStatus = params.get("paymentStatus") || "";
    const district = params.get("district") || "";
    const thana = params.get("thana") || "";
    const orderStatusAddedAtFrom = params.get("orderStatusAddedAtFrom") || "";
    const orderStatusAddedAtTo = params.get("orderStatusAddedAtTo") || "";
    const courierStatus = params.get("courierStatus") || "";
    const orderCourier = params.get("orderCourier") || "";
    const productIds = params.get("productIds") || "";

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

    // Order status added at filter
    if (orderStatusAddedAtFrom || orderStatusAddedAtTo) {
      const dateFilter: any = {};
      if (orderStatusAddedAtFrom)
        dateFilter.$gte = new Date(orderStatusAddedAtFrom);
      if (orderStatusAddedAtTo)
        dateFilter.$lte = new Date(orderStatusAddedAtTo);
      orderLookupPipeline.push({
        $match: { order_status_added_at: dateFilter },
      });
    }

    // Employee filter
    if (employee && employee !== "unassigned") {
      try {
        orderLookupPipeline.push({
          $match: { assigned_to: new mongoose.Types.ObjectId(employee) },
        });
      } catch {
        // invalid ObjectId, skip
      }
    } else if (employee === "unassigned") {
      orderLookupPipeline.push({
        $match: {
          $or: [{ assigned_to: { $exists: false } }, { assigned_to: null }],
        },
      });
    }

    // Order source filter
    if (orderSource) {
      const sourceIds = orderSource
        .split(",")
        .map((id: string) => {
          try {
            return new mongoose.Types.ObjectId(id.trim());
          } catch {
            return null;
          }
        })
        .filter(Boolean);
      if (sourceIds.length > 0) {
        orderLookupPipeline.push({
          $match: { order_source: { $in: sourceIds } },
        });
      }
    }

    // Order tag filter
    if (orderTag) {
      const tagIds = orderTag
        .split(",")
        .map((id: string) => {
          try {
            return new mongoose.Types.ObjectId(id.trim());
          } catch {
            return null;
          }
        })
        .filter(Boolean);
      if (tagIds.length > 0) {
        orderLookupPipeline.push({ $match: { order_tag: { $in: tagIds } } });
      }
    }

    // Payment status filter
    if (paymentStatus && paymentStatus !== "all") {
      orderLookupPipeline.push({ $match: { payment_status: paymentStatus } });
    }

    // District filter
    if (district && district !== "All District") {
      orderLookupPipeline.push({
        $match: { district: { $regex: district, $options: "i" } },
      });
    }

    // Thana filter
    if (thana) {
      orderLookupPipeline.push({
        $match: { thana: { $regex: thana, $options: "i" } },
      });
    }

    // Courier status filter
    if (courierStatus) {
      const statuses = courierStatus
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
      if (statuses.length > 0) {
        orderLookupPipeline.push({
          $match: { courier_status: { $in: statuses } },
        });
      }
    }

    // Courier filter
    if (orderCourier && orderCourier !== "all") {
      orderLookupPipeline.push({ $match: { courier: orderCourier } });
    }

    // Product IDs filter — filter OrderItems by specific variant IDs directly
    const productIdFilter: mongoose.Types.ObjectId[] = [];
    if (productIds) {
      productIds.split(",").forEach((id: string) => {
        try {
          productIdFilter.push(new mongoose.Types.ObjectId(id.trim()));
        } catch {
          /* skip */
        }
      });
    }

    // Build initial match for OrderItem (productIds filter if specified)
    const orderItemInitialMatch: any = {};
    if (productIdFilter.length > 0) {
      orderItemInitialMatch.product_variant_id = { $in: productIdFilter };
    }

    // First, get total count for pagination
    const totalCountPipeline: any[] = [
      // Filter OrderItems by productIds early if specified
      ...(Object.keys(orderItemInitialMatch).length > 0
        ? [{ $match: orderItemInitialMatch }]
        : []),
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
      // Group by variant to count unique product variants
      {
        $group: {
          _id: "$product_variant_id",
        },
      },
      {
        $count: "totalProducts",
      },
    );

    const countResult = await OrderItemModel.aggregate(totalCountPipeline);
    const totalItems = countResult[0]?.totalProducts || 0;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Main aggregation pipeline
    const mainPipeline: any[] = [
      // Filter OrderItems by productIds early if specified
      ...(Object.keys(orderItemInitialMatch).length > 0
        ? [{ $match: orderItemInitialMatch }]
        : []),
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
      // Project needed fields including prices from variant and product
      {
        $project: {
          variant_id: "$variant._id",
          product_title: "$product.title",
          variant_sku: "$variant.SKU",
          variant_regular_price: "$variant.regular_price",
          variant_special_price: "$variant.special_price",
          variant_image: {
            $arrayElemAt: [{ $ifNull: ["$variant.image_url", []] }, 0],
          },
          product_image: { $arrayElemAt: ["$product.images", 0] },
          order_quantity: "$quantity",
          unit_price: "$unit_price",
          subtotal: "$subtotal",
          discount_type: "$discount_type",
          discount_amount: "$discount_amount",
          grand_total: "$grand_total",
          available_stock: "$variant.stock",
        },
      },
      // Group by variant
      {
        $group: {
          _id: "$variant_id",
          title: { $first: "$product_title" },
          sku: { $first: "$variant_sku" },
          regular_price: { $first: "$variant_regular_price" },
          special_price: { $first: "$variant_special_price" },
          variant_image: { $first: "$variant_image" },
          product_image: { $first: "$product_image" },
          total_order_quantity: { $sum: "$order_quantity" },
          total_amount: { $sum: "$subtotal" },
          total_discount: { $sum: "$discount_amount" },
          total_after_discount: { $sum: "$grand_total" },
          available_quantity: {
            $first: "$available_stock",
          },
        },
      },
      // Lookup variant attributes with attribute name and item name
      {
        $lookup: {
          from: "variantattributes",
          let: { variantId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$variant_id", "$$variantId"] } } },
            {
              $lookup: {
                from: "attributes",
                localField: "attribute_id",
                foreignField: "_id",
                as: "attribute",
              },
            },
            {
              $unwind: { path: "$attribute", preserveNullAndEmptyArrays: true },
            },
            {
              $lookup: {
                from: "attributeitems",
                localField: "attribute_item_id",
                foreignField: "_id",
                as: "attributeItem",
              },
            },
            {
              $unwind: {
                path: "$attributeItem",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                _id: 0,
                attribute_name: "$attribute.attribute_name",
                item_name: "$attributeItem.item_name",
              },
            },
          ],
          as: "variant_attributes",
        },
      },
      {
        $project: {
          _id: 1,
          title: 1,
          sku: 1,
          regular_price: 1,
          special_price: 1,
          images: { $ifNull: ["$variant_image", "$product_image"] },
          available_quantity: { $ifNull: ["$available_quantity", 0] },
          order_quantity: "$total_order_quantity",
          amount: "$total_amount",
          discount: "$total_discount",
          after_discount: "$total_after_discount",
          attributes: {
            $reduce: {
              input: "$variant_attributes",
              initialValue: "",
              in: {
                $cond: {
                  if: { $eq: ["$$value", ""] },
                  then: {
                    $concat: [
                      "$$this.attribute_name",
                      ": ",
                      "$$this.item_name",
                    ],
                  },
                  else: {
                    $concat: [
                      "$$value",
                      " | ",
                      "$$this.attribute_name",
                      ": ",
                      "$$this.item_name",
                    ],
                  },
                },
              },
            },
          },
        },
      },
      // Sort by order quantity descending (default)
      { $sort: { order_quantity: -1 } },
      // Apply pagination (should be after sorting)
      { $skip: skip },
      { $limit: itemsPerPage },
    );

    console.log(
      "Main aggregation pipeline:",
      JSON.stringify(mainPipeline, null, 2),
    );

    const orderItemsWithProducts = await OrderItemModel.aggregate(mainPipeline);

    console.log(
      "Fetched",
      Array.isArray(orderItemsWithProducts) ? orderItemsWithProducts.length : 0,
      "products for report.",
    );

    // Format response
    const reportData = orderItemsWithProducts.map((item) => ({
      _id: item._id,
      title: item.title,
      sku: item.sku || "",
      attributes: item.attributes || "",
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
