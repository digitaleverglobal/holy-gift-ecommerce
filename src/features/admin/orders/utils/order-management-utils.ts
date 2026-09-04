import { PipelineStage } from "mongoose";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ORDER_STATUS_TABS } from "../types/order-management";

// Types for better type safety
interface OrderManagementFiltersParams {
  orderCreatedStartDate?: string;
  orderCreatedEndDate?: string;
  courierSubmittedStartDate?: string;
  courierSubmittedEndDate?: string;
  noteAddedStartDate?: string;
  noteAddedEndDate?: string;
  orderStatusAddedAtFrom?: string;
  orderStatusAddedAtTo?: string;
  employee?: string;
  orderStatus?: string;
  orderSource?: string;
  courier?: string;
  courierStatus?: string;
  paymentStatus?: string;
  courierCharged?: boolean;
  duplicateOrder?: boolean;
  search?: string;
  tab?: string;
  product?: string;
  page?: number;
  limit?: number;
  sellType?: string;
}

/**
 * Build match conditions for MongoDB aggregation pipeline
 */
export function buildMatchConditions(
  filters: OrderManagementFiltersParams
): Record<string, any> {
  const matchConditions: Record<string, any> = {};

  // Date range filters
  if (filters.orderCreatedStartDate && filters.orderCreatedEndDate) {
    matchConditions.createdAt = {
      $gte: new Date(filters.orderCreatedStartDate),
      $lte: new Date(filters.orderCreatedEndDate),
    };
  }

  if (filters.courierSubmittedStartDate && filters.courierSubmittedEndDate) {
    matchConditions.courier_submitted_at = {
      $gte: new Date(filters.courierSubmittedStartDate),
      $lte: new Date(filters.courierSubmittedEndDate),
    };
  }

  // Note added date filter - check for recent updates in staff_note or order_note
  if (filters.noteAddedStartDate && filters.noteAddedEndDate) {
    matchConditions.$or = [
      {
        updatedAt: {
          $gte: new Date(filters.noteAddedStartDate),
          $lte: new Date(filters.noteAddedEndDate),
        },
        staff_note: { $exists: true, $ne: "" },
      },
      {
        updatedAt: {
          $gte: new Date(filters.noteAddedStartDate),
          $lte: new Date(filters.noteAddedEndDate),
        },
        order_note: { $exists: true, $ne: "" },
      },
    ];
  }

  // Order status added date filter
  if (filters.orderStatusAddedAtFrom && filters.orderStatusAddedAtTo) {
    matchConditions.order_status_added_at = {
      $gte: new Date(filters.orderStatusAddedAtFrom),
      $lte: new Date(filters.orderStatusAddedAtTo),
    };
  }

  // Status filters
  if (filters.orderStatus && filters.orderStatus !== "all") {
    matchConditions.order_status = filters.orderStatus;
  }

  // Tab-based status filter (takes precedence over orderStatus filter)
  if (filters.tab && filters.tab !== "all") {
    matchConditions.order_status = filters.tab;
  }

  // Employee filter
  if (filters.employee && filters.employee !== "all") {
    matchConditions.assigned_to = filters.employee;
  }

  // Order source filter
  if (filters.orderSource && filters.orderSource !== "all") {
    matchConditions.order_source = filters.orderSource;
  }

  // Courier filter
  if (filters.courier && filters.courier !== "all") {
    matchConditions.courier = filters.courier;
  }

  // Courier status filter
  if (filters.courierStatus && filters.courierStatus !== "all") {
    matchConditions.courier_status = filters.courierStatus;
  }

  // Payment status filter
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    matchConditions.payment_status = filters.paymentStatus;
  }

  // Courier charged filter
  if (filters.courierCharged === true) {
    matchConditions.courier_charge_to_me = { $gt: 0 };
  } else if (filters.courierCharged === false) {
    matchConditions.$or = [
      { courier_charge_to_me: { $eq: 0 } },
      { courier_charge_to_me: { $exists: false } },
    ];
  }

  // Search filter (invoice ID or mobile number)
  if (filters.search) {
    const searchRegex = new RegExp(filters.search, "i");
    matchConditions.$or = [
      { invoice_id: searchRegex },
      { external_order_number: searchRegex },
      { phone: searchRegex },
      { "customer_snapshot.phone": searchRegex },
      { "customer_snapshot.email": searchRegex },
      { reference_no: searchRegex },
    ];
  }

  // Duplicate order filter (phone number appears multiple times)
  if (filters.duplicateOrder === true) {
    // This will be handled separately in the pipeline
  }

  // Sell type filter (bump or cross-sell)
  if (filters.sellType && filters.sellType !== "all") {
    if (filters.sellType === "bump") {
      matchConditions.is_bump_order = true;
    } else if (filters.sellType === "cross") {
      matchConditions.has_additional_products = true;
      matchConditions.sale_type = { $in: ["cs_sell", "ts_sell"] };
    }
  }

  return matchConditions;
}

/**
 * Build basic MongoDB aggregation pipeline for orders
 */
export function buildBasicOrdersPipeline(
  filters: OrderManagementFiltersParams
): PipelineStage[] {
  const matchConditions = buildMatchConditions(filters);

  const pipeline: PipelineStage[] = [
    { $match: matchConditions },

    // Populate customer with field selection
    {
      $lookup: {
        from: "customers",
        localField: "customer",
        foreignField: "_id",
        as: "customer",
        pipeline: [
          {
            $project: {
              name: 1,
              phone: 1,
              email: 1,
              completed_orders: 1,
              cancelled_orders: 1,
              district: 1,
              thana: 1,
            },
          },
        ],
      },
    } as PipelineStage,
    {
      $unwind: {
        path: "$customer",
        preserveNullAndEmptyArrays: true,
      },
    } as PipelineStage,

    // Populate assigned employee with field selection
    {
      $lookup: {
        from: "admins",
        localField: "assigned_to",
        foreignField: "_id",
        as: "assigned_to",
        pipeline: [
          {
            $project: {
              name: 1,
              email: 1,
            },
          },
        ],
      },
    } as PipelineStage,
    {
      $unwind: {
        path: "$assigned_to",
        preserveNullAndEmptyArrays: true,
      },
    } as PipelineStage,

    // Populate order source with field selection
    {
      $lookup: {
        from: "ordersources",
        localField: "order_source",
        foreignField: "_id",
        as: "order_source",
        pipeline: [
          {
            $project: {
              name: 1,
            },
          },
        ],
      },
    } as PipelineStage,
    {
      $unwind: {
        path: "$order_source",
        preserveNullAndEmptyArrays: true,
      },
    } as PipelineStage,

    // Populate order items
    {
      $lookup: {
        from: "orderitems",
        localField: "_id",
        foreignField: "order_id",
        as: "items",
      },
    } as PipelineStage,

    // Sort by creation date (newest first)
    { $sort: { createdAt: -1 } } as PipelineStage,
  ];

  // Handle duplicate orders filter
  if (filters.duplicateOrder === true) {
    // Add a pre-stage to count phone occurrences
    pipeline.unshift({
      $addFields: {
        phoneOccurrences: {
          $size: {
            $filter: {
              input: "$$ROOT",
              cond: { $eq: ["$$this.phone", "$phone"] },
            },
          },
        },
      },
    } as PipelineStage);

    pipeline.push({
      $match: {
        phoneOccurrences: { $gt: 1 },
      },
    } as PipelineStage);
  }

  return pipeline;
}

/**
 * Build extended MongoDB aggregation pipeline with product population
 */
export function buildExtendedOrdersPipeline(
  filters: OrderManagementFiltersParams
): PipelineStage[] {
  const basicPipeline = buildBasicOrdersPipeline(filters);

  // Find the index of the items lookup
  const itemsLookupIndex = basicPipeline.findIndex(
    (stage) =>
      "$lookup" in stage && (stage as any).$lookup?.from === "orderitems"
  );

  // Insert product population stages after items lookup
  const extendedStages: PipelineStage[] = [
    // Populate product variants for items
    {
      $lookup: {
        from: "productvariants",
        localField: "items.product_variant_id",
        foreignField: "_id",
        as: "itemVariants",
      },
    } as PipelineStage,

    // Populate products for variants
    {
      $lookup: {
        from: "products",
        localField: "itemVariants.product_id",
        foreignField: "_id",
        as: "itemProducts",
      },
    } as PipelineStage,

    // Add fields to merge item data with product info
    {
      $addFields: {
        items: {
          $map: {
            input: "$items",
            as: "item",
            in: {
              $mergeObjects: [
                "$$item",
                {
                  product_info: {
                    $let: {
                      vars: {
                        variant: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: "$itemVariants",
                                cond: {
                                  $eq: [
                                    "$$this._id",
                                    "$$item.product_variant_id",
                                  ],
                                },
                              },
                            },
                            0,
                          ],
                        },
                      },
                      in: {
                        variant: "$$variant",
                        product: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: "$itemProducts",
                                cond: {
                                  $eq: ["$$this._id", "$$variant.product_id"],
                                },
                              },
                            },
                            0,
                          ],
                        },
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      },
    } as PipelineStage,

    // Clean up temporary fields
    {
      $unset: ["itemVariants", "itemProducts"],
    } as PipelineStage,
  ];

  // Insert extended stages after items lookup
  basicPipeline.splice(itemsLookupIndex + 1, 0, ...extendedStages);

  // Product filter (applied after population)
  if (filters.product && filters.product !== "all") {
    basicPipeline.push({
      $match: {
        "items.product_info.product._id": filters.product,
      },
    } as PipelineStage);
  }

  // Add addFields stage to ensure cross-sell fields are explicitly included
  basicPipeline.push({
    $addFields: {
      has_additional_products: { $ifNull: ["$has_additional_products", false] },
      sale_type: { $ifNull: ["$sale_type", "normal"] },
      additional_products_amount: { $ifNull: ["$additional_products_amount", 0] },
      is_bump_order: { $ifNull: ["$is_bump_order", false] },
      parent_order_id: { $ifNull: ["$parent_order_id", null] },
    },
  } as PipelineStage);

  // Populate parent order if exists
  basicPipeline.push({
    $lookup: {
      from: "orders",
      localField: "parent_order_id",
      foreignField: "_id",
      as: "parent_order",
      pipeline: [
        {
          $project: {
            _id: 1,
            invoice_id: 1,
          },
        },
      ],
    },
  } as PipelineStage);

  basicPipeline.push({
    $unwind: {
      path: "$parent_order",
      preserveNullAndEmptyArrays: true,
    },
  } as PipelineStage);

  return basicPipeline;
}

/**
 * Get counts for each tab/status
 */
export async function getTabCounts(
  filters: OrderManagementFiltersParams
): Promise<Record<string, number>> {
  const tabCounts: Record<string, number> = {};

  // Create base match conditions excluding the status filter
  const baseFilters = { ...filters };
  delete (baseFilters as any).tab;
  delete (baseFilters as any).orderStatus;

  const baseMatchConditions = buildMatchConditions(baseFilters);

  // Get count for each status
  for (const tab of ORDER_STATUS_TABS) {
    const matchConditions = { ...baseMatchConditions };

    if (tab.value !== "all") {
      matchConditions.order_status = tab.value;
    }

    const count = await OrderModel.countDocuments(matchConditions);
    tabCounts[tab.value] = count;
  }

  return tabCounts;
}

/**
 * Get available filter options
 */
export async function getFilterOptions() {
  const [employees, orderSources, products] = await Promise.all([
    AdminModel.find({ status: "active" }).select("name email").lean(),
    OrderSourceModel.find({ status: "active" }).select("name").lean(),
    ProductModel.find({ status: "active" }).select("name").lean(),
  ]);

  return {
    employees:
      employees?.map((emp: any) => ({
        _id: emp._id.toString(),
        name: emp.name,
        email: emp.email,
      })) || [],
    orderSources:
      orderSources?.map((source: any) => ({
        _id: source._id.toString(),
        name: source.name,
      })) || [],
    orderTags: [], // Add order tags model if available
    products:
      products?.map((product: any) => ({
        _id: product._id.toString(),
        name: product.name,
      })) || [],
  };
}

/**
 * Transform order data for API response
 */
export function transformOrderData(orders: any[]): any[] {
  return orders.map((order) => {
    const customerSnapshot = order.customer_snapshot || {};

    return {
      ...order,
      _id: order._id.toString(),
      invoice_id: order.invoice_id || "",
      status: order.order_status || order.status || "pending",
      notes: order.notes || order.staff_note || order.order_note || "",
      address: order.shipping_address || order.address || "",
      payment_status: order.payment_status || "unpaid",
      customer: order.customer
        ? {
            ...order.customer,
            _id: order.customer._id.toString(),
          }
        : {
            _id: "",
            name: customerSnapshot.name || "Guest customer",
            phone: customerSnapshot.phone || "",
            email: customerSnapshot.email || "",
            is_snapshot: true,
          },
      assigned_to: order.assigned_to
        ? {
            ...order.assigned_to,
            _id: order.assigned_to._id.toString(),
          }
        : null,
      order_source: order.order_source
        ? {
            ...order.order_source,
            _id: order.order_source._id.toString(),
        }
        : null,
      // Preserve sales attribution used by the existing order-management UI.
      has_additional_products: order.has_additional_products || false,
      sale_type: order.sale_type || "normal",
      additional_products_amount: order.additional_products_amount || 0,
      is_bump_order: order.is_bump_order || false,
      parent_order_id: order.parent_order_id?.toString() || null,
      parent_order: order.parent_order
        ? {
            _id: order.parent_order._id.toString(),
            invoice_id: order.parent_order.invoice_id || "",
          }
        : null,
      items:
        order.items?.map((item: any) => {
          const populatedVariant = item.product_info?.variant;
          const populatedProduct = item.product_info?.product;
          // Extended aggregation exposes populated channel mappings through
          // product_info. Keep compatibility with already-populated callers.
          const legacyPopulatedVariant =
            item.product_variant_id &&
            typeof item.product_variant_id === "object" &&
            "_id" in item.product_variant_id
              ? item.product_variant_id
              : null;

          return {
            ...item,
            _id: item._id.toString(),
            product_variant_id: populatedVariant
              ? {
                  ...populatedVariant,
                  _id: populatedVariant._id?.toString(),
                  product_id: populatedProduct
                    ? {
                        ...populatedProduct,
                        _id: populatedProduct._id?.toString(),
                    }
                    : null,
                }
              : legacyPopulatedVariant
                ? {
                    ...legacyPopulatedVariant,
                    _id: legacyPopulatedVariant._id?.toString(),
                  }
                : null,
          };
        }) || [],
    };
  });
}

/**
 * Parse search parameters for validation
 */
export function parseSearchParams(
  searchParams: Record<string, string | string[] | undefined>
): Record<string, string> {
  const queryParams: Record<string, string> = {};

  Object.entries(searchParams).forEach(([key, value]) => {
    if (typeof value === "string") {
      queryParams[key] = value;
    } else if (Array.isArray(value)) {
      queryParams[key] = value[0] || "";
    }
  });

  return queryParams;
}
