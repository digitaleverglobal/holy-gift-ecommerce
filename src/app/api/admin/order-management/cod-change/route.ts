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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Get current user session using getToken for API routes
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const currentUser = token.user as any;

    // 🔹 ROLE-BASED ACCESS CONTROL
    // Check if user is super_admin or master_admin to determine access level
    const isSuperAdmin = currentUser.role === "superadmin" || currentUser.role === "masteradmin";

    const url = new URL(request.url);
    const params = url.searchParams;

    // Build merged object with only present keys (all optional)
    const merged: Record<string, string> = {};
    for (const key of orderManagementQueryKeysName) {
      const val = params.get(key);
      if (val !== null) merged[key] = val;
    }

    // Build base filter object
    const matchStage: any = {};

    // 🔹 COD CHANGE FILTER (ALWAYS APPLIED)
    // This page only shows orders where cod_change is true AND not yet approved
    matchStage.cod_change = true;
    matchStage.$or = [
      { cod_change_approved: false },
      { cod_change_approved: { $exists: false } },
    ];

    // 🔹 ROLE-BASED FILTERING (First Layer)
    // If user is NOT super_admin, restrict to only orders assigned to them
    // This filter is applied early and will be combined with other filters
    if (!isSuperAdmin) {
      matchStage.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
      console.log(
        "🔒 Access Control: Regular admin - only assigned orders visible"
      );
    } else {
      console.log("✅ Access Control: Super admin - all orders visible");
    }

    // NOTE: We do NOT filter by order status (ref parameter) for COD Change page
    // All orders with cod_change:true are shown regardless of status

    if (merged.paymentStatus && merged.paymentStatus !== "all") {
      matchStage.payment_status = merged.paymentStatus;
    }

    if (merged?.duplicateOrder === "true") {
      matchStage.is_duplicate = true;
    }

    if (merged.from || merged.to) {
      matchStage.createdAt = {};
      if (merged.from)
        matchStage.createdAt.$gte = parseDate(merged.from, new Date(0));
      if (merged.to)
        matchStage.createdAt.$lte = parseDate(merged.to, new Date());
    }

    if (merged.holdFollowUpFrom || merged.holdFollowUpTo) {
      matchStage.follow_up_date = {};
      if (merged.holdFollowUpFrom)
        matchStage.follow_up_date.$gte = parseDate(
          merged.holdFollowUpFrom,
          new Date(0)
        );
      if (merged.holdFollowUpTo)
        matchStage.follow_up_date.$lte = parseDate(
          merged.holdFollowUpTo,
          new Date()
        );
    }

    if (merged.orderTag)
      matchStage.order_tag = { $in: merged.orderTag.split(",") };

    if (merged.orderCourier && merged.orderCourier !== "All Courier")
      matchStage.courier = merged.orderCourier;

    // 🔹 EMPLOYEE FILTER (Only for super_admin)
    // Regular admins can only see their assigned orders (already filtered above)
    // Super admins can filter by specific employee(s) if provided
    if (merged.employee && isSuperAdmin) {
      let assignedToId: any = merged.employee;
      if (Array.isArray(assignedToId)) {
        assignedToId = assignedToId.map((id: string) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        });
        matchStage.assigned_to = { $in: assignedToId };
      } else {
        try {
          assignedToId = new mongoose.Types.ObjectId(assignedToId);
        } catch {}
        matchStage.assigned_to = assignedToId;
      }
      console.log("🔍 Super admin filtering by employee:", merged.employee);
    }

    if (merged.courierStatus)
      matchStage.courier_status = { $in: merged.courierStatus.split(",") };

    // District Filter
    if (merged.district) {
      matchStage.district = { $regex: merged.district, $options: "i" };
    }

    // Thana Filter
    if (merged.thana) {
      matchStage.thana = { $regex: merged.thana, $options: "i" };
    }

    // Print Status Filter
    if (merged.printStatus) {
      if (merged.printStatus === "printed") {
        matchStage.is_printed = true;
      } else if (merged.printStatus === "not_printed") {
        matchStage.is_printed = { $ne: true };
      }
    }

    // Order Amount Filters
    if (merged.orderAmountMin || merged.orderAmountMax) {
      matchStage.grand_total = {};
      if (merged.orderAmountMin) {
        const minAmount = parseFloat(merged.orderAmountMin);
        if (!isNaN(minAmount)) {
          matchStage.grand_total.$gte = minAmount;
        }
      }
      if (merged.orderAmountMax) {
        const maxAmount = parseFloat(merged.orderAmountMax);
        if (!isNaN(maxAmount)) {
          matchStage.grand_total.$lte = maxAmount;
        }
      }
    }

    // Progress Status Filter
    if (merged.progressStatus && merged.progressStatus !== "all") {
      const now = new Date();
      const currentTime = now.getTime();
      const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

      if (merged.progressStatus === "need-action") {
        matchStage.$expr = {
          $eq: [
            {
              $dateToString: {
                format: "%Y-%m-%d %H:%M:%S",
                date: "$createdAt",
              },
            },
            {
              $dateToString: {
                format: "%Y-%m-%d %H:%M:%S",
                date: "$updatedAt",
              },
            },
          ],
        };
      } else if (merged.progressStatus === "normal") {
        matchStage.$expr = {
          $and: [
            {
              $ne: [
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$createdAt",
                  },
                },
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$updatedAt",
                  },
                },
              ],
            },
            { $gte: ["$updatedAt", tenHoursAgo] },
          ],
        };
      } else if (merged.progressStatus === "poor") {
        matchStage.$expr = {
          $and: [
            {
              $ne: [
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$createdAt",
                  },
                },
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$updatedAt",
                  },
                },
              ],
            },
            { $lt: ["$updatedAt", tenHoursAgo] },
          ],
        };
      }
    }

    // Order Status Added At Filter
    if (merged.orderStatusAddedAtFrom || merged.orderStatusAddedAtTo) {
      matchStage.order_status_added_at = {};
      if (merged.orderStatusAddedAtFrom) {
        matchStage.order_status_added_at.$gte = parseDate(
          merged.orderStatusAddedAtFrom,
          new Date(0)
        );
      }
      if (merged.orderStatusAddedAtTo) {
        matchStage.order_status_added_at.$lte = parseDate(
          merged.orderStatusAddedAtTo,
          new Date()
        );
      }
    }

    if (merged.courierSubmittedAtFrom || merged.courierSubmittedAtTo) {
      matchStage.courier_submitted_at = {};
      if (merged.courierSubmittedAtFrom)
        matchStage.courier_submitted_at.$gte = parseDate(
          merged.courierSubmittedAtFrom,
          new Date(0)
        );
      if (merged.courierSubmittedAtTo)
        matchStage.courier_submitted_at.$lte = parseDate(
          merged.courierSubmittedAtTo,
          new Date()
        );
    }

    // Handle search query
    if (merged.query) {
      const keyword = merged.query.trim();
      matchStage.$or = [
        { "customer.name": { $regex: keyword, $options: "i" } },
        { "customer.phone": { $regex: keyword, $options: "i" } },
        { invoice_id: { $regex: keyword, $options: "i" } },
        { shipping_address: { $regex: keyword, $options: "i" } },
      ];
    }

    // Pagination
    const page = Number(merged.page) || 1;
    const limit = Number(merged.limit) || 10;
    const skip = (page - 1) * limit;

    // ⚡ OPTIMIZED PIPELINE: Apply all simple filters FIRST, then expensive lookups AFTER pagination
    const pipeline: any[] = [];

    // 🎯 STEP 1: Apply ALL simple filters first (no lookups needed)
    const earlyMatchStage: any = {
      // COD CHANGE FILTER (ALWAYS APPLIED)
      cod_change: true,
      $or: [
        { cod_change_approved: false },
        { cod_change_approved: { $exists: false } },
      ],
    };

    // Role-based filtering
    if (!isSuperAdmin) {
      earlyMatchStage.assigned_to = new mongoose.Types.ObjectId(String(currentUser._id));
    }

    // Copy all filters that don't require lookups
    if (matchStage.payment_status)
      earlyMatchStage.payment_status = matchStage.payment_status;
    if (matchStage.is_duplicate !== undefined)
      earlyMatchStage.is_duplicate = matchStage.is_duplicate;
    if (matchStage.createdAt) earlyMatchStage.createdAt = matchStage.createdAt;
    if (matchStage.follow_up_date)
      earlyMatchStage.follow_up_date = matchStage.follow_up_date;
    if (matchStage.order_tag) earlyMatchStage.order_tag = matchStage.order_tag;
    if (matchStage.courier) earlyMatchStage.courier = matchStage.courier;
    if (matchStage.assigned_to && isSuperAdmin)
      earlyMatchStage.assigned_to = matchStage.assigned_to;
    if (matchStage.courier_status)
      earlyMatchStage.courier_status = matchStage.courier_status;
    if (matchStage.district) earlyMatchStage.district = matchStage.district;
    if (matchStage.thana) earlyMatchStage.thana = matchStage.thana;
    if (matchStage.is_printed !== undefined)
      earlyMatchStage.is_printed = matchStage.is_printed;
    if (matchStage.grand_total)
      earlyMatchStage.grand_total = matchStage.grand_total;
    if (matchStage.order_status_added_at)
      earlyMatchStage.order_status_added_at = matchStage.order_status_added_at;
    if (matchStage.courier_submitted_at)
      earlyMatchStage.courier_submitted_at = matchStage.courier_submitted_at;
    if (matchStage.$expr) earlyMatchStage.$expr = matchStage.$expr;

    // Order source filter (early - before lookup)
    if (merged.orderSource) {
      earlyMatchStage.order_source = {
        $in: merged.orderSource.split(",").map((id: string) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        }),
      };
    }

    pipeline.push({ $match: earlyMatchStage });

    // 🎯 STEP 2: Lightweight customer lookup (only for search functionality or customer level filter)
    const needsCustomerLookup = merged.query || merged.customerLevel;

    if (needsCustomerLookup) {
      pipeline.push(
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
                  alternative_phone: 1,
                  total_completed_order: 1,
                  total_order: 1,
                },
              },
            ],
          },
        },
        {
          $unwind: {
            path: "$customer",
            preserveNullAndEmptyArrays: true,
          },
        }
      );
    }

    // 🎯 STEP 3: Apply search filter (requires customer data)
    if (merged.query) {
      const keyword = merged.query.trim();
      pipeline.push({
        $match: {
          $or: [
            { "customer.name": { $regex: keyword, $options: "i" } },
            { "customer.phone": { $regex: keyword, $options: "i" } },
            { invoice_id: { $regex: keyword, $options: "i" } },
            { shipping_address: { $regex: keyword, $options: "i" } },
          ],
        },
      });
    }

    // 🎯 STEP 4: Product variant filter (only if productIds provided)
    if (merged.productIds) {
      const variantIds = merged.productIds
        .split(",")
        .map((id) => new mongoose.Types.ObjectId(id.trim()));

      pipeline.push({
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "order_id",
          as: "items",
        },
      });

      pipeline.push({
        $match: {
          "items.product_variant_id": { $in: variantIds },
        },
      });

      pipeline.push({
        $project: {
          items: 0,
        },
      });
    }

    // 🎯 STEP 5: Customer level filter (if specified)
    if (merged.customerLevel && merged.customerLevel !== "all") {
      const levelFilter = parseInt(merged.customerLevel);

      if (!needsCustomerLookup) {
        pipeline.push(
          {
            $lookup: {
              from: "customers",
              localField: "customer",
              foreignField: "_id",
              as: "customer",
              pipeline: [
                {
                  $project: {
                    total_completed_order: 1,
                    total_order: 1,
                  },
                },
              ],
            },
          },
          {
            $unwind: {
              path: "$customer",
              preserveNullAndEmptyArrays: true,
            },
          }
        );
      }

      pipeline.push({
        $addFields: {
          customer_level: {
            $cond: [
              {
                $and: [
                  { $eq: [{ $ifNull: ["$customer.total_completed_order", 0] }, 0] },
                  { $gte: [{ $ifNull: ["$customer.total_order", 0] }, 3] },
                ],
              },
              -1,
              {
                $cond: [
                  { $gte: [{ $ifNull: ["$customer.total_completed_order", 0] }, 11] },
                  4,
                  {
                    $cond: [
                      { $gte: [{ $ifNull: ["$customer.total_completed_order", 0] }, 6] },
                      3,
                      {
                        $cond: [
                          {
                            $and: [
                              { $gte: [{ $ifNull: ["$customer.total_completed_order", 0] }, 2] },
                              { $lte: [{ $ifNull: ["$customer.total_completed_order", 0] }, 5] },
                            ],
                          },
                          2,
                          {
                            $cond: [
                              { $eq: [{ $ifNull: ["$customer.total_completed_order", 0] }, 1] },
                              1,
                              0,
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      });

      pipeline.push({
        $match: {
          customer_level: levelFilter,
        },
      });
    }

    // 🎯 STEP 6: Note filter (if date range specified)
    if (merged.noteAddedAtFrom || merged.noteAddedAtTo) {
      pipeline.push(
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
                  createdAt: {
                    $gte: merged.noteAddedAtFrom
                      ? parseDate(merged.noteAddedAtFrom, new Date(0))
                      : new Date(0),
                    $lte: merged.noteAddedAtTo
                      ? parseDate(merged.noteAddedAtTo, new Date())
                      : new Date(),
                  },
                },
              },
              { $limit: 1 },
            ],
            as: "has_staff_note_in_range",
          },
        },
        {
          $match: {
            $expr: { $gt: [{ $size: "$has_staff_note_in_range" }, 0] },
          },
        },
        {
          $project: {
            has_staff_note_in_range: 0,
          },
        }
      );
    }

    // 🎯 STEP 7: PAGINATION with Facet (count + paginated data)
    // This limits how many documents we process in expensive lookups
    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [
          { $sort: { createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          // 🎯 NOW do expensive lookups ONLY on the paginated subset
          // Customer lookup (full details)
          {
            $lookup: {
              from: "customers",
              localField: "customer",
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
          // Order items with nested product lookups - ONLY for paginated results
          {
            $lookup: {
              from: "orderitems",
              localField: "_id",
              foreignField: "order_id",
              as: "items",
              pipeline: [
                {
                  $lookup: {
                    from: "productvariants",
                    localField: "product_variant_id",
                    foreignField: "_id",
                    as: "product_variant_id",
                    pipeline: [
                      {
                        $lookup: {
                          from: "products",
                          localField: "product_id",
                          foreignField: "_id",
                          as: "product_id",
                          pipeline: [
                            {
                              $project: {
                                title: 1,
                                slug: 1,
                                images: { $slice: ["$images", 1] },
                                regular_price: 1,
                                special_price: 1,
                                category_id: 1,
                                brand: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $unwind: {
                          path: "$product_id",
                          preserveNullAndEmptyArrays: true,
                        },
                      },
                      {
                        $project: {
                          SKU: 1,
                          regular_price: 1,
                          special_price: 1,
                          stock: 1,
                          image_url: 1,
                          product_id: 1,
                        },
                      },
                    ],
                  },
                },
                {
                  $unwind: {
                    path: "$product_variant_id",
                    preserveNullAndEmptyArrays: true,
                  },
                },
                {
                  $project: {
                    quantity: 1,
                    unit_price: 1,
                    subtotal: 1,
                    grand_total: 1,
                    return_quantity: 1,
                    return_status: 1,
                    product_variant_id: 1,
                  },
                },
                { $limit: 5 },
              ],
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
          // Activity log lookup
          {
            $lookup: {
              from: "activitylogs",
              let: { orderId: "$_id" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ["$entity_type", "Order"] },
                        { $eq: ["$entity_id", { $toString: "$$orderId" }] },
                      ],
                    },
                  },
                },
                { $sort: { created_at: -1 } },
                { $limit: 1 },
                {
                  $lookup: {
                    from: "admins",
                    localField: "user_id",
                    foreignField: "_id",
                    as: "admin_details",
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
                    path: "$admin_details",
                    preserveNullAndEmptyArrays: true,
                  },
                },
                {
                  $project: {
                    action_type: 1,
                    entity_type: 1,
                    entity_id: 1,
                    description: 1,
                    created_at: 1,
                    admin_details: 1,
                  },
                },
              ],
              as: "activity_log",
            },
          },
          {
            $unwind: {
              path: "$activity_log",
              preserveNullAndEmptyArrays: true,
            },
          },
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
          // Admin lookups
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
          // Final projection - merge customer_full back to customer
          {
            $addFields: {
              customer: {
                $cond: [
                  { $ifNull: ["$customer_full", false] },
                  "$customer_full",
                  "$customer",
                ],
              },
            },
          },
          {
            $project: {
              customer_full: 0,
              customer_level: 0,
            },
          },
        ],
      },
    });

    // Execute aggregation with timeout and error handling
    let result;
    try {
      result = await OrderModel.aggregate(pipeline);
    } catch (aggregationError: any) {
      console.error("🚀 COD Change Aggregation Error:", {
        message: aggregationError.message,
        code: aggregationError.code,
        timeout: aggregationError.code === 50,
      });
      console.error("Failed pipeline:", JSON.stringify(pipeline, null, 2));
      throw aggregationError;
    }

    // Woo orders often import with a blank shipping_address and no linked
    // customer, so fall back to the customer snapshot taken at import.
    const orders = (result[0]?.data || []).map((order: any) => ({
      ...order,
      shipping_address:
        order.shipping_address ||
        order.customer_snapshot?.shipping_address?.address_1 ||
        order.customer_snapshot?.billing_address?.address_1 ||
        "",
      customer:
        order.customer ||
        (order.customer_snapshot
          ? {
              _id: "",
              name: order.customer_snapshot.name || "Guest customer",
              phone: order.customer_snapshot.phone || "",
              email: order.customer_snapshot.email || "",
              is_snapshot: true,
            }
          : order.customer),
    }));
    const total = result[0]?.metadata?.[0]?.total || 0;

    console.log("✅ COD Change Aggregation completed:", {
      ordersCount: orders.length,
      total,
      page,
      limit,
    });

    return createSuccessResponse({ data: orders, total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}
