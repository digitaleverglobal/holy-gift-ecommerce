import {
  parseDetailIds,
  splitFacetPipeline,
  summarizeOrderFacet,
} from "@/features/admin/order-management/orders/server/summaryOrders";
import { MAX_ORDER_PAGE_SIZE } from "@/features/admin/order-management/orders/utils/chunkedOrders";
import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
import mongoose from "mongoose";
import { getToken } from "next-auth/jwt";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { env } from "@/config";
import { fetchFraudCheckServer } from "@/lib/fraud-check/serverFetchFraudCheck";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { orderItemLookup } from "@/features/admin/order-management/orders/server/orderItemLookup";
import {
  hydrateOrderItems,
  lightweightOrderItemLookup,
} from "@/features/admin/order-management/orders/server/batchOrderItems";
import {
  buildOrderFilterStages,
  readOrderFilterParams,
  resolveOrderAccessScope,
  resolveSearchCustomerIds,
} from "@/features/admin/order-management/orders/server/orderFilterPipeline";

// ⚡ CRITICAL PERFORMANCE INDEXES - Ensure these exist in MongoDB:
// Priority 1 (Most Important - Apply These First):
// db.orders.createIndex({ "order_status": 1, "createdAt": -1 })
// db.orders.createIndex({ "assigned_to": 1, "createdAt": -1 })
// db.orders.createIndex({ "order_source": 1, "createdAt": -1 })
// db.orders.createIndex({ "payment_status": 1 })
// db.orders.createIndex({ "createdAt": -1 })

// Priority 2 (High Impact):
// db.orders.createIndex({ "courier": 1, "createdAt": -1 })
// db.orders.createIndex({ "courier_status": 1 })
// db.orders.createIndex({ "district": 1 })
// db.orders.createIndex({ "follow_up_date": 1 })
// db.orders.createIndex({ "order_tag": 1 })

// Priority 3 (Useful for specific filters):
// db.orders.createIndex({ "customer": 1 })
// db.orders.createIndex({ "is_printed": 1 })
// db.orders.createIndex({ "is_duplicate": 1 })
// db.orders.createIndex({ "grand_total": 1 })
// db.orders.createIndex({ "order_status_added_at": 1 })
// db.orders.createIndex({ "courier_submitted_at": 1 })

// Compound indexes for common filter combinations:
// db.orders.createIndex({ "order_status": 1, "assigned_to": 1, "createdAt": -1 })
// db.orders.createIndex({ "order_status": 1, "order_source": 1, "createdAt": -1 })

// Related collections:
// db.customers.createIndex({ "phone": 1 })
// db.customers.createIndex({ "alternative_phone": 1 })
// db.customers.createIndex({ "total_completed_order": 1 })
// db.orderitems.createIndex({ "order_id": 1 })
// db.ordernotes.createIndex({ "order_id": 1, "note_type": 1, "status": 1, "createdAt": -1 })
// ⚡ COURIER HISTORY MOVED TO FRONTEND
// fetchCourierHistory has been moved to frontend for better API performance
// See: src/lib/api/courier-history.ts and src/hooks/useCourierHistory.ts

// The orders page gives up on this API after 30s; without a server-side limit
// MongoDB kept running the abandoned query while a Retry started another, and
// stacked queries took the (single-node) database down. Stop first.
const ORDER_QUERY_MAX_TIME_MS = 25_000;

// Runs the count and the page as two queries — see splitFacetPipeline — and
// returns the `[{ metadata, data }]` shape the $facet used to produce.
async function runOrderPipeline(pipeline: any[]) {
  const { countPipeline, dataPipeline } = splitFacetPipeline(pipeline);
  const [metadata, data] = await Promise.all([
    OrderModel.aggregate(countPipeline).option({
      maxTimeMS: ORDER_QUERY_MAX_TIME_MS,
    }),
    OrderModel.aggregate(dataPipeline).option({
      maxTimeMS: ORDER_QUERY_MAX_TIME_MS,
    }),
  ]);
  return [{ metadata, data }];
}

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 Received GET request for order management");
    await connectToDatabase();

    // Get current user session using getToken for API routes
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    console.log("🔐 Token Debug:", {
      hasToken: !!token,
      hasTokenUser: !!token?.user,
      userId: token?.user?._id,
      userEmail: token?.user?.email,
      userRole: token?.user?.role,
      tokenKeys: token ? Object.keys(token) : [],
    });

    if (!token || !token.user) {
      console.error("❌ Authorization failed - no token or token.user");
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const currentUser = token.user as any;
    console.log("👤 Current User:", {
      _id: currentUser._id,
      email: currentUser.email,
      role: currentUser.role,
      hasAdminRole: !!currentUser.admin_role,
    });

    const url = new URL(request.url);
    const params = url.searchParams;
    const detailIds = parseDetailIds(params.get("detailIds"));
    const summaryOnly = params.get("view") === "summary" && !detailIds;

    // Build merged object with only present keys (all optional)
    const merged: Record<string, string> = {};
    for (const key of orderManagementQueryKeysName) {
      const val = params.get(key);
      if (val !== null) merged[key] = val;
    }
    // ═══ FILTERS: single source of truth ═══
    // The order table, the status tab counts and the Order Items dialog all
    // build their order selection with buildOrderFilterStages, so a filter
    // added to orderFilterPipeline.ts reaches every one of them at once.
    const filterParams = readOrderFilterParams(params);
    const [accessScope, searchCustomerIds] = await Promise.all([
      resolveOrderAccessScope(currentUser),
      resolveSearchCustomerIds(filterParams.query),
    ]);
    const scope = { ...accessScope, searchCustomerIds };
    const {
      stages: filterStages,
      matchStage,
      customerHydrated,
    } = buildOrderFilterStages(filterParams, scope);

    console.log(
      scope.restrictToAssignee
        ? `🔒 Access Control: only orders assigned to ${scope.restrictToAssignee}`
        : "✅ Access Control: all orders visible",
    );

    // Pagination
    const page = Number(merged.page) || 1;
    const limit = Math.min(Number(merged.limit) || 10, MAX_ORDER_PAGE_SIZE);
    // `offset` lets the table load a large page in chunks (see
    // utils/chunkedOrders.ts); without it, skip follows page/limit as before.
    const offset = Number(params.get("offset"));
    const skip =
      params.get("offset") !== null && Number.isInteger(offset) && offset >= 0
        ? offset
        : (page - 1) * limit;

    // ⚡ OPTIMIZED PIPELINE: filter first, expensive lookups after pagination
    const pipeline: any[] = [];

    if (detailIds) {
      pipeline.push({
        $match: {
          _id: { $in: detailIds.map((id) => new mongoose.Types.ObjectId(id)) },
        },
      });
    }

    // Field match + the lookups search / productIds / customerLevel / notes need
    pipeline.push(...filterStages);

    // After the search/level lookup, `customer` holds the document itself
    const needsCustomerLookup = customerHydrated;

    // Operational rollback: set ORDER_MANAGEMENT_BATCH_ITEMS=false to retain
    // the legacy query at every page size. This does not cache any order data.
    const useBatchedItems =
      !summaryOnly && limit > 100 && process.env.ORDER_MANAGEMENT_BATCH_ITEMS !== "false";

    // 🎯 STEP 7: PAGINATION with Facet (count + paginated data)
    // This limits how many documents we process in expensive lookups
    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [
          // `_id` breaks createdAt ties (bulk imports, store sync), so the
          // order is identical across requests and chunks/pages never repeat
          // or skip a row.
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: skip },
          { $limit: limit },
          // 🎯 NOW do expensive lookups ONLY on the paginated subset
          {
            $lookup: {
              from: "customers",
              localField: needsCustomerLookup ? "customer._id" : "customer",
              foreignField: "_id",
              as: "customer_full",
              pipeline: [
                {
                  $project: {
                    name: 1,
                    phone: 1,
                    alternative_phone: 1,
                    email: 1,
                    address: 1,
                    customer_tag: 1,
                    total_order: 1,
                    total_completed_order: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$customer_full",
              preserveNullAndEmptyArrays: true,
            },
          },
          // Keep small pages on the original path; batch repeated variants on large pages.
          useBatchedItems ? lightweightOrderItemLookup : orderItemLookup,
          // Order source lookup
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
                    description: 1,
                    is_active: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$order_source",
              preserveNullAndEmptyArrays: true,
            },
          },
          // Staff note lookup
          {
            $lookup: {
              from: "ordernotes",
              let: { orderId: "$_id" },
              pipeline: [
                {
                  $match: {
                    $expr: { $eq: ["$order_id", "$$orderId"] },
                    note_type: "staff_note",
                    status: "active",
                  },
                },
                { $sort: { createdAt: -1 } },
                { $limit: 1 },
                {
                  $project: {
                    content: 1,
                    created_by: 1,
                    createdAt: 1,
                  },
                },
              ],
              as: "staff_note",
            },
          },
          {
            $unwind: {
              path: "$staff_note",
              preserveNullAndEmptyArrays: true,
            },
          },
          // Admin lookups (assigned_to, created_by, etc.)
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
                    role: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$assigned_to",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: "admins",
              localField: "created_by",
              foreignField: "_id",
              as: "created_by",
              pipeline: [
                {
                  $project: {
                    name: 1,
                    email: 1,
                    role: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$created_by",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: "admins",
              localField: "assign_by",
              foreignField: "_id",
              as: "assign_by",
              pipeline: [
                {
                  $project: {
                    name: 1,
                    email: 1,
                    role: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$assign_by",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: "admins",
              localField: "printed_by",
              foreignField: "_id",
              as: "printed_by",
              pipeline: [
                {
                  $project: {
                    name: 1,
                    email: 1,
                    role: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$printed_by",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: "admins",
              localField: "last_updated_by",
              foreignField: "_id",
              as: "last_updated_by",
              pipeline: [
                {
                  $project: {
                    name: 1,
                    email: 1,
                    role: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$last_updated_by",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: "paymentgateways",
              localField: "payment_method",
              foreignField: "_id",
              as: "payment_gateway",
              pipeline: [
                {
                  $project: {
                    title: 1,
                    type: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$payment_gateway",
              preserveNullAndEmptyArrays: true,
            },
          },
          // Lookup parent order for bump orders
          {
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
          },
          {
            $unwind: {
              path: "$parent_order",
              preserveNullAndEmptyArrays: true,
            },
          },
          // Lookup staff notes for each order
          {
            $lookup: {
              from: "ordernotes",
              let: { orderId: "$_id" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ["$order_id", "$$orderId"] },
                        { $eq: ["$note_type", "staff_note"] },
                        { $eq: ["$status", "active"] },
                      ],
                    },
                  },
                },
                {
                  $lookup: {
                    from: "admins",
                    localField: "created_by",
                    foreignField: "_id",
                    as: "created_by",
                    pipeline: [{ $project: { name: 1, email: 1 } }],
                  },
                },
                {
                  $sort: { createdAt: -1 },
                },
              ],
              as: "staff_notes",
            },
          },
          // Get the latest (most recent) staff note for quick access
          {
            $addFields: {
              staff_note: {
                $arrayElemAt: ["$staff_notes", 0],
              },
            },
          },
          // Final projection - merge customer_full back to customer
          {
            $addFields: {
              customer: {
                $mergeObjects: [
                  {
                    _id: {
                      $ifNull: ["$customer_snapshot.external_customer_id", ""],
                    },
                    name: {
                      $ifNull: ["$customer_snapshot.name", "Guest customer"],
                    },
                    email: { $ifNull: ["$customer_snapshot.email", ""] },
                    completed_orders: 0,
                    cancelled_orders: 0,
                    total_completed_order: 0,
                    total_order: 0,
                    is_snapshot: true,
                  },
                  { $ifNull: ["$customer_full", {}] },
                  {
                    phone: {
                      $cond: [
                        {
                          $ne: [
                            { $ifNull: ["$customer_full.phone", ""] },
                            "",
                          ],
                        },
                        "$customer_full.phone",
                        {
                          $cond: [
                            {
                              $ne: [
                                {
                                  $ifNull: [
                                    "$customer_snapshot.phone",
                                    "",
                                  ],
                                },
                                "",
                              ],
                            },
                            "$customer_snapshot.phone",
                            {
                              $ifNull: [
                                "$customer_full.alternative_phone",
                                "",
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  },
                ],
              },
              order_source: {
                $ifNull: [
                  "$order_source",
                  {
                    _id: "",
                    name: {
                      $switch: {
                        branches: [
                          {
                            case: { $eq: ["$source_channel", "woocommerce"] },
                            then: "WooCommerce",
                          },
                          {
                            case: { $eq: ["$source_channel", "shopify"] },
                            then: "Shopify",
                          },
                        ],
                        default: "",
                      },
                    },
                    is_active: true,
                  },
                ],
              },
            },
          },
          {
            $project: {
              customer_full: 0,
              customer_level: 0, // Remove temporary field
            },
          },
        ],
      },
    });

    if (summaryOnly) {
      const index = pipeline.findIndex((stage) => stage.$facet);
      pipeline[index] = summarizeOrderFacet(pipeline[index]);
    }

    // Execute aggregation
    console.log(
      "⚡ Executing OPTIMIZED aggregation with",
      pipeline.length,
      "stages",
    );
    console.log("📊 Match Stage Filters:", JSON.stringify(matchStage, null, 2));
    console.log(
      "🔍 Pipeline stages:",
      pipeline.map((stage, i) => `${i}: ${Object.keys(stage)[0]}`).join(", "),
    );

    let result;
    let itemStrategy = summaryOnly ? "summary" : useBatchedItems ? "batch" : "legacy";
    let itemHydrationMs = 0;
    const aggregationStartedAt = performance.now();
    let aggregationMs = 0;
    try {
      result = await runOrderPipeline(pipeline);
      aggregationMs = performance.now() - aggregationStartedAt;
      if (useBatchedItems) {
        let hydrated = false;
        const hydrationStartedAt = performance.now();
        try {
          hydrated = await hydrateOrderItems(
            result[0]?.data || [],
            async (stages) =>
              OrderModel.db
                .collection("orderitems")
                .aggregate<{ _id: unknown }>(stages)
                .toArray(),
          );
        } catch {
          // Retry the complete legacy query below instead of returning partial items.
          console.warn("Order item batching failed; retrying the legacy query");
        }
        itemHydrationMs = performance.now() - hydrationStartedAt;
        if (!hydrated) {
          itemStrategy = "fallback";
          const legacyPipeline = pipeline.map((stage) =>
            stage.$facet
              ? {
                  ...stage,
                  $facet: {
                    ...stage.$facet,
                    data: stage.$facet.data.map((itemStage: any) =>
                      itemStage === lightweightOrderItemLookup
                        ? orderItemLookup
                        : itemStage,
                    ),
                  },
                }
              : stage,
          );
          const retryStartedAt = performance.now();
          result = await runOrderPipeline(legacyPipeline);
          aggregationMs += performance.now() - retryStartedAt;
        }
      }
    } catch (aggregationError) {
      console.error("🚀 Aggregation Error:", aggregationError);
      console.error("Failed pipeline:", JSON.stringify(pipeline, null, 2));
      throw aggregationError;
    }

    const orders = result[0]?.data || [];
    let total = result[0]?.metadata?.[0]?.total || 0;

    console.log("✅ Aggregation completed:", {
      ordersCount: orders.length,
      total: total,
      page,
      limit,
    });

    // 🎯 TRANSFORM ORDER DATA: Convert ObjectIds to strings for frontend
    const transformedOrders = orders.map((order: any, index: number) => {
      // Debug: Log bump order fields for first few orders
      if (index < 3) {
        console.log("🔍 Order before transform:", {
          id: order._id,
          invoice_id: order.invoice_id,
          is_bump_order: order.is_bump_order,
          parent_order_id: order.parent_order_id,
          parent_order_id_type: typeof order.parent_order_id,
          parent_order: order.parent_order,
        });
      }

      const transformed = {
        ...order,
        _id: order._id?.toString() || order._id,
        // Woo orders show address_1 from the customer snapshot. Woo sends a
        // blank shipping block when only billing was filled, so fall back.
        shipping_address:
          order.source_channel === "woocommerce"
            ? order.customer_snapshot?.shipping_address?.address_1 ||
              order.customer_snapshot?.billing_address?.address_1 ||
              order.shipping_address ||
              ""
            : order.shipping_address,
        // Convert ObjectIds to strings
        customer: order.customer? {
          ...order.customer,
          _id: order.customer._id?.toString() || order.customer._id,
          customer_tag: order.customer.customer_tag?.toString() || order.customer.customer_tag,
        } : order.customer,
        order_source: order.order_source? {
          ...order.order_source,
          _id: order.order_source._id?.toString() || order.order_source._id,
        } : order.order_source,
        order_tag: order.order_tag?.toString() || order.order_tag,
        customer_tag: order.customer_tag?.toString() || order.customer_tag,
        assigned_to: order.assigned_to? {
          ...order.assigned_to,
          _id: order.assigned_to._id?.toString() || order.assigned_to._id,
        } : order.assigned_to,
        created_by: order.created_by? {
          ...order.created_by,
          _id: order.created_by._id?.toString() || order.created_by._id,
        } : order.created_by,
        assign_by: order.assign_by? {
          ...order.assign_by,
          _id: order.assign_by._id?.toString() || order.assign_by._id,
        } : order.assign_by,
        printed_by: order.printed_by? {
          ...order.printed_by,
          _id: order.printed_by._id?.toString() || order.printed_by._id,
        } : order.printed_by,
        payment_method: order.payment_method?.toString() || order.payment_method,
        payment_gateway: order.payment_gateway? {
          ...order.payment_gateway,
          _id: order.payment_gateway._id?.toString() || order.payment_gateway._id,
        } : order.payment_gateway,
        // Bump order fields - convert ObjectIds to strings
        is_bump_order: Boolean(order.is_bump_order),
        // 🎁 Spin & Win badge data for the order list
        has_spin_reward: Boolean(order.has_spin_reward),
        spin_reward: order.spin_reward?.reward_code
          ? {
              reward_code: order.spin_reward.reward_code,
              reward_type: order.spin_reward.reward_type,
              reward_label: order.spin_reward.reward_label,
              discount_amount: order.spin_reward.discount_amount || 0,
              campaign_name: order.spin_reward.campaign_name || "",
            }
          : null,
        // Handle populated parent_order_id (it becomes an object after $lookup)
        parent_order_id: (() => {
          if (!order.parent_order_id) return null;
          // If it's already a string, return it
          if (typeof order.parent_order_id === 'string') return order.parent_order_id;
          // If it's an ObjectId (has toString), use it
          if (order.parent_order_id.toString && typeof order.parent_order_id.toString === 'function') {
            const str = order.parent_order_id.toString();
            // Check if it's the "[object Object]" string (means it's a plain object, not ObjectId)
            if (str === '[object Object]' && order.parent_order_id._id) {
              return order.parent_order_id._id.toString();
            }
            return str;
          }
          // Fallback for plain objects (after $lookup populate)
          if (order.parent_order_id._id) {
            return order.parent_order_id._id.toString();
          }
          return null;
        })(),
        parent_order: order.parent_order? {
          _id: order.parent_order._id?.toString?.() || '',
          invoice_id: order.parent_order.invoice_id || "",
        } : null,
      };

      // Debug: Log bump order fields after transform for first few orders
      if (index < 3) {
        console.log("✅ Order after transform:", {
          invoice_id: transformed.invoice_id,
          is_bump_order: transformed.is_bump_order,
          parent_order_id: transformed.parent_order_id,
          parent_order_id_type: typeof transformed.parent_order_id,
          parent_order: transformed.parent_order,
        });
      }

      return transformed;
    });

    // 🎯 COURIER SUCCESS RATE FILTER (Only when filter is active)
    // This filter requires fetching courier history, so it's applied post-aggregation
    // to avoid slowing down queries that don't need it
    let filteredOrders = transformedOrders;

    if (merged.courierSuccessRate && merged.courierSuccessRate !== "All") {
      console.log(
        "🔍 Applying courier success rate filter:",
        merged.courierSuccessRate,
      );

      // Step 1: Collect unique phone numbers from current page orders
      const uniquePhones = Array.from(
        new Set(
          transformedOrders
            .map((o: any) => o.customer?.phone || o.customer_full?.phone)
            .filter(Boolean) as string[],
        ),
      );

      console.log(
        `📞 Fetching courier history for ${uniquePhones.length} unique phone numbers...`,
      );

      // Step 2: Fetch courier history in parallel for all phones using new fraud check API
      const historyMap = new Map<string, any>();
      await Promise.all(
        uniquePhones.map(async (phone) => {
          try {
            const history = await fetchFraudCheckServer(phone, currentUser._id);
            if (history?.mobile_number) {
              historyMap.set(phone, history);
            }
          } catch (error) {
            console.warn(
              `Failed to fetch fraud check data for ${phone}:`,
              error,
            );
            // Continue without this history data
          }
        }),
      );

      // Step 3: Parse filter value (e.g., "70" or "lower-70")
      const filterValue = merged.courierSuccessRate;
      const isLowerThan = filterValue.startsWith("lower-");
      const threshold = parseFloat(
        isLowerThan ? filterValue.replace("lower-", "") : filterValue,
      );

      // Step 4: Filter orders based on success rate
      filteredOrders = transformedOrders.filter((order: any) => {
        const phone = order.customer?.phone || order.customer_full?.phone;
        if (!phone) return false;

        const courierHistory = historyMap.get(phone);
        if (!courierHistory) return false;

        const success = courierHistory.total_delivered || 0;
        const failed = courierHistory.total_cancel || 0;
        const total = success + failed;

        if (total === 0) return false;

        const successRate = (success / total) * 100;

        // Apply filter based on threshold type
        if (isLowerThan) {
          return successRate < threshold;
        } else {
          return successRate >= threshold;
        }
      });

      console.log(
        `✅ Filtered ${transformedOrders.length} orders to ${
          filteredOrders.length
        } based on courier success rate ${
          isLowerThan ? "<" : ">="
        } ${threshold}%`,
      );

      // Important: Update total count based on filtered results
      // Note: This is an approximation since we only filtered the current page
      // For accurate total, we'd need to fetch history for all orders, which would be too slow
      // So we show filtered results from current page only
      total = filteredOrders.length;
    }

    // Debug: Log final data being returned
    console.log("📤 Returning orders:", {
      count: filteredOrders.length,
      bumpOrders: filteredOrders.filter((o: any) => o.is_bump_order).length,
      firstOrder: filteredOrders[0] ? {
        invoice_id: filteredOrders[0].invoice_id,
        is_bump_order: filteredOrders[0].is_bump_order,
        parent_order_id: filteredOrders[0].parent_order_id,
        parent_order_id_type: typeof filteredOrders[0].parent_order_id,
        parent_order: filteredOrders[0].parent_order,
      } : null,
    });

    const response = createSuccessResponse({
      data: filteredOrders,
      total,
      page,
      limit,
      // Add metadata if courier filter was applied
      ...(merged.courierSuccessRate &&
        merged.courierSuccessRate !== "All" && {
          metadata: {
            courierFilterApplied: true,
            courierSuccessRateFilter: merged.courierSuccessRate,
            note: "Courier success rate filter applied to current page results only",
          },
        }),
    });

    response.headers.set(
      "Server-Timing",
      `order_query;dur=${aggregationMs.toFixed(1)}, order_items;dur=${itemHydrationMs.toFixed(1)};desc="${itemStrategy}"`,
    );
    return response;

    // REMOVED: Blocking courier history fetch that slows down the API
    // Add courier history only if explicitly requested via query param
    /* const orderWith = await (async () => {
      // Step 1: collect unique phones
      const uniquePhones = Array.from(
        new Set(
          orders.map((o: any) => o.customer?.phone).filter(Boolean) as string[]
        )
      );

      // Step 2: fetch courier history in parallel, store in a map
      const historyMap = new Map<string, any>();
      await Promise.all(
        uniquePhones.map(async (phone) => {
          const history = await fetchCourierHistory(phone);
          historyMap.set(phone, history);
        })
      );

      // Step 3: map back to orders
      return orders.map((order: any) => {
        const phone = order.customer?.phone;
        if (!phone) return order;

        const courierHistory = historyMap.get(phone);
        return courierHistory?.mobile_number
          ? { ...order, courier_history: courierHistory }
          : order;
      });
    })();
    */
  } catch (error) {
    console.error("❌ Order Management API Error:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined,
    });
    return handleApiError(error);
  }
}
