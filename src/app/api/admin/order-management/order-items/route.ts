import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { env } from "@/config";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  buildOrderFilterStages,
  readOrderFilterParams,
  resolveOrderAccessScope,
  resolveSearchCustomerIds,
} from "@/features/admin/order-management/orders/server/orderFilterPipeline";

// ═══════════════════════════════════════════════════════════════
// ORDER ITEMS — product breakdown of the currently filtered orders
// ═══════════════════════════════════════════════════════════════
// Powers the "Order Items" dialog on the Order Management page.
//
// Shape of the query (the previous implementation did the exact opposite and
// was the reason the dialog took so long):
//   1. Select the orders FIRST, through the shared filter pipeline, so indexes
//      do the work and the date/status/courier filters cut the set down before
//      anything is joined.
//   2. Join the items of those orders only.
//   3. Group by variant.
//   4. Only THEN join variant/product/attribute documents — once per variant
//      instead of once per order item.
// Totals come back from the same single pass via $facet, so there is no second
// count query duplicating all of the above.

/** Variants returned at most; the dialog warns when this is hit. */
const ROW_LIMIT = 5000;

/**
 * Items added to an order more than this long after the order was created are
 * treated as cross-sell for legacy orders written before OrderItem carried an
 * explicit is_cross_sell flag (items saved during checkout land within seconds).
 */
const CROSS_SELL_BACKFILL_TOLERANCE_MS = 2 * 60 * 1000;

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        rows: [],
        totals: { orderCount: 0, crossOrderCount: 0, nonCrossOrderCount: 0 },
        truncated: false,
      });
    }

    const currentUser = token.user as any;
    // Exactly the same filter state the order table and the status counts use
    const params = readOrderFilterParams(new URL(request.url).searchParams);
    const [accessScope, searchCustomerIds, canSeeCost] = await Promise.all([
      resolveOrderAccessScope(currentUser),
      resolveSearchCustomerIds(params.query),
      // Purchase cost is only sent to staff who can see purchase costs
      hasPermission(PERMISSIONS.PURCHASE.CREATE_VIEW),
    ]);
    const { stages } = buildOrderFilterStages(params, {
      ...accessScope,
      searchCustomerIds,
    });

    // The stored flag wins whenever the item carries one (everything written
    // since OrderItem.is_cross_sell exists does). Items predating it fall back
    // to: the order is marked cross-sell AND the item outlived the order's own
    // creation, i.e. it was added later rather than at checkout.
    const isCrossSellExpr = {
      $cond: [
        { $eq: [{ $type: "$item.is_cross_sell" }, "bool"] },
        "$item.is_cross_sell",
        {
          $and: [
            {
              $or: [
                { $eq: ["$has_additional_products", true] },
                { $in: ["$sale_type", ["cs_sell", "ts_sell"]] },
              ],
            },
            {
              $gt: [
                "$item.createdAt",
                { $add: ["$createdAt", CROSS_SELL_BACKFILL_TOLERANCE_MS] },
              ],
            },
          ],
        },
      ],
    };

    const sumIfCross = (expr: any) => ({
      $sum: { $cond: ["$is_cross_sell", expr, 0] },
    });

    const pipeline: any[] = [
      ...stages,
      // Drop everything the item breakdown does not need before joining
      {
        $project: {
          _id: 1,
          createdAt: 1,
          has_additional_products: 1,
          sale_type: 1,
        },
      },
      {
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "order_id",
          as: "item",
          pipeline: [
            {
              $project: {
                product_variant_id: 1,
                quantity: 1,
                subtotal: 1,
                discount_amount: 1,
                grand_total: 1,
                is_cross_sell: 1,
                createdAt: 1,
                product_title_snapshot: 1,
                sku_snapshot: 1,
              },
            },
          ],
        },
      },
      { $unwind: "$item" },
      // Channel items may be unmapped — they have no variant to report on
      { $match: { "item.product_variant_id": { $ne: null } } },
      { $addFields: { is_cross_sell: isCrossSellExpr } },
      {
        $facet: {
          rows: [
            {
              $group: {
                _id: "$item.product_variant_id",
                title_snapshot: { $first: "$item.product_title_snapshot" },
                sku_snapshot: { $first: "$item.sku_snapshot" },
                order_ids: { $addToSet: "$_id" },
                cross_order_ids: {
                  $addToSet: { $cond: ["$is_cross_sell", "$_id", null] },
                },
                non_cross_order_ids: {
                  $addToSet: { $cond: ["$is_cross_sell", null, "$_id"] },
                },
                item_count: { $sum: 1 },
                order_quantity: { $sum: { $ifNull: ["$item.quantity", 0] } },
                amount: { $sum: { $ifNull: ["$item.subtotal", 0] } },
                discount: { $sum: { $ifNull: ["$item.discount_amount", 0] } },
                after_discount: { $sum: { $ifNull: ["$item.grand_total", 0] } },
                cross_item_count: sumIfCross(1),
                cross_order_quantity: sumIfCross({
                  $ifNull: ["$item.quantity", 0],
                }),
                cross_amount: sumIfCross({ $ifNull: ["$item.subtotal", 0] }),
                cross_discount: sumIfCross({
                  $ifNull: ["$item.discount_amount", 0],
                }),
                cross_after_discount: sumIfCross({
                  $ifNull: ["$item.grand_total", 0],
                }),
              },
            },
            { $sort: { order_quantity: -1, _id: 1 } },
            // One extra row tells the caller the cap was hit
            { $limit: ROW_LIMIT + 1 },
            // ⬇ Display joins run once per variant, not once per order item
            {
              $lookup: {
                from: "productvariants",
                localField: "_id",
                foreignField: "_id",
                as: "variant",
                pipeline: [
                  {
                    $project: {
                      SKU: 1,
                      stock: 1,
                      regular_price: 1,
                      special_price: 1,
                      image_url: 1,
                      product_id: 1,
                      ...(canSeeCost ? { unit_price: 1 } : {}),
                    },
                  },
                ],
              },
            },
            { $unwind: { path: "$variant", preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: "products",
                localField: "variant.product_id",
                foreignField: "_id",
                as: "product",
                pipeline: [{ $project: { title: 1, images: 1 } }],
              },
            },
            { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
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
                      pipeline: [{ $project: { attribute_name: 1 } }],
                    },
                  },
                  {
                    $unwind: {
                      path: "$attribute",
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $lookup: {
                      from: "attributeitems",
                      localField: "attribute_item_id",
                      foreignField: "_id",
                      as: "attributeItem",
                      pipeline: [{ $project: { item_name: 1 } }],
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
                title: {
                  $ifNull: [
                    "$product.title",
                    { $ifNull: ["$title_snapshot", "Unknown Product"] },
                  ],
                },
                sku: { $ifNull: ["$variant.SKU", { $ifNull: ["$sku_snapshot", ""] }] },
                regular_price: "$variant.regular_price",
                special_price: "$variant.special_price",
                ...(canSeeCost
                  ? { unit_price: { $ifNull: ["$variant.unit_price", 0] } }
                  : {}),
                image: {
                  $ifNull: [
                    { $arrayElemAt: [{ $ifNull: ["$variant.image_url", []] }, 0] },
                    { $arrayElemAt: [{ $ifNull: ["$product.images", []] }, 0] },
                  ],
                },
                available_quantity: { $ifNull: ["$variant.stock", 0] },
                item_count: 1,
                order_count: { $size: "$order_ids" },
                cross_order_count: {
                  $size: { $setDifference: ["$cross_order_ids", [null]] },
                },
                non_cross_order_count: {
                  $size: { $setDifference: ["$non_cross_order_ids", [null]] },
                },
                order_quantity: 1,
                amount: 1,
                discount: 1,
                after_discount: 1,
                cross_item_count: 1,
                cross_order_quantity: 1,
                cross_amount: 1,
                cross_discount: 1,
                cross_after_discount: 1,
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
          ],
          // Distinct order counts cannot be summed from the rows (an order can
          // hold several variants), so they are counted here over the same set.
          totals: [
            {
              $group: {
                _id: null,
                all_orders: { $addToSet: "$_id" },
                cross_orders: {
                  $addToSet: { $cond: ["$is_cross_sell", "$_id", null] },
                },
                non_cross_orders: {
                  $addToSet: { $cond: ["$is_cross_sell", null, "$_id"] },
                },
              },
            },
            {
              $project: {
                _id: 0,
                orderCount: { $size: "$all_orders" },
                crossOrderCount: {
                  $size: { $setDifference: ["$cross_orders", [null]] },
                },
                nonCrossOrderCount: {
                  $size: { $setDifference: ["$non_cross_orders", [null]] },
                },
              },
            },
          ],
        },
      },
    ];

    const [result] = await OrderModel.aggregate(pipeline).allowDiskUse(true);

    const allRows = result?.rows || [];
    const truncated = allRows.length > ROW_LIMIT;
    const rows = truncated ? allRows.slice(0, ROW_LIMIT) : allRows;

    return createSuccessResponse({
      rows,
      totals: result?.totals?.[0] || {
        orderCount: 0,
        crossOrderCount: 0,
        nonCrossOrderCount: 0,
      },
      truncated,
      rowLimit: ROW_LIMIT,
      dateRange: { from: params.from || null, to: params.to || null },
    });
  } catch (error) {
    console.error("Order Items API Error:", error);
    return handleApiError(error);
  }
}
