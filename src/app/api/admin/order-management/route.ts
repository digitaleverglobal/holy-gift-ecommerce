import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { FraudCheckResult } from "@/features/admin/fraud-checker/components/FraudCheckerPage";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
import mongoose from "mongoose";
import { getToken } from "next-auth/jwt";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { env } from "@/config";
import { useUserPermissionsStore } from "@/store/user-permission-store";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Console } from "console";
import { AdminModel } from "@/database/models";

// ⚡ PERFORMANCE TIP: Ensure these MongoDB indexes exist for optimal performance:
// db.orders.createIndex({ "order_status": 1, "createdAt": -1 })
// db.orders.createIndex({ "assigned_to": 1, "createdAt": -1 })
// db.orders.createIndex({ "customer": 1 })
// db.orders.createIndex({ "courier_status": 1 })
// db.orders.createIndex({ "order_source": 1 })
// db.orders.createIndex({ "district": 1 })
// db.orders.createIndex({ "customer_phone": 1 })

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

// Helper function to escape special regex characters
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  try {
    // Reduced delay for better performance
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout

    const response = await fetch(`https://ci.aisheba.com/api/${mobileNumber}`, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    const details = await response.json();

    const Summaries = details?.data?.Summaries || {};

    // Safely extract values with fallbacks
    const steadfast = Summaries.Steadfast || {};
    const redx = Summaries.RedX || {};
    const pathao = Summaries.Pathao || {};
    const paperfly = Summaries.Paperfly || {};

    // Calculate totals
    const totalParcels =
      (steadfast["Total Parcels"] || 0) +
      (redx["Total Parcels"] || 0) +
      (pathao["Total Delivery"] || 0) +
      (paperfly["Total Parcels"] || 0);

    const totalDelivered =
      (steadfast["Delivered Parcels"] || 0) +
      (redx["Delivered Parcels"] || 0) +
      (pathao["Successful Delivery"] || 0) +
      (paperfly["Delivered Parcels"] || 0);

    const totalCancel =
      (steadfast["Canceled Parcels"] || 0) +
      (redx["Canceled Parcels"] || 0) +
      (pathao["Canceled Delivery"] || 0) +
      (paperfly["Canceled Parcels"] || 0);

    return {
      mobile_number: mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      apis: {
        Pathao: {
          total_parcels: pathao["Total Delivery"] || 0,
          total_delivered_parcels: pathao["Successful Delivery"] || 0,
          total_cancelled_parcels: pathao["Canceled Delivery"] || 0,
        },
        Steadfast: {
          total_parcels: steadfast["Total Parcels"] || 0,
          total_delivered_parcels: steadfast["Delivered Parcels"] || 0,
          total_cancelled_parcels: steadfast["Canceled Parcels"] || 0,
        },
        RedX: {
          total_parcels: redx["Total Parcels"] || 0,
          total_delivered_parcels: redx["Delivered Parcels"] || 0,
          total_cancelled_parcels: redx["Canceled Parcels"] || 0,
        },
        Paperfly: {
          total_parcels: paperfly["Total Parcels"] || 0,
          total_delivered_parcels: paperfly["Delivered Parcels"] || 0,
          total_cancelled_parcels: paperfly["Canceled Parcels"] || 0,
        },
      },
    };
  } catch (error) {
    console.error("Error fetching courier history:", error);

    // Return fallback data in case of error
    return {
      mobile_number: mobileNumber,
      total_parcels: 0,
      total_delivered: 0,
      total_cancel: 0,
      apis: {
        Pathao: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Steadfast: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        RedX: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Paperfly: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
      },
    };
  }
};
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Get current user session using getToken for API routes
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    // console.log("Session Token:", token);

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // 🔹 ROLE-BASED ACCESS CONTROL
    // Check if user is super_admin to determine access level
    const isSuperAdmin = currentUser.role === "superadmin";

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

    // 🔹 ROLE-BASED FILTERING (First Layer)
    // If user is NOT super_admin, restrict to only orders assigned to them
    // This filter is applied early and will be combined with other filters
    if (!isSuperAdmin) {
      console.log(
        "Not super admin user, checking has permision to seel all order....."
      );

      // check the employee has permission to see all orders
      const user = await AdminModel.findOne({ email: currentUser.email })
        .populate({
          path: "admin_role",
          populate: { path: "permissions", model: "Permission" },
        })
        .exec();
      // console.log("Current User Permissions:", user?.admin_role?.permissions);

      const hasPermission = user?.admin_role?.permissions.find(
        (p: any) => p.permission_code === PERMISSIONS.ORDER.EVERYONE_ALL
      );

      console.log("check permission:", hasPermission);
      if (!hasPermission) {
        matchStage.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
        console.log(
          "🔒 Access Control: Regular admin - only assigned orders visible"
        );
      }
    } else {
      console.log("✅ Access Control: Super admin - all orders visible");
    }

    if (merged.ref && merged.ref !== "all") {
      if (merged.ref === "hold_follow_up") {
        matchStage.order_status = "hold";
      } else {
        matchStage.order_status = merged.ref;
      }
    }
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
    // Order source filtering is now applied early in the pipeline before lookups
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
        // Match documents where is_printed is not true (includes false, null, undefined, and missing field)
        matchStage.is_printed = { $ne: true };
      }
      // "all" or empty string means no filter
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
        // Orders where updatedAt equals createdAt (no status changes yet)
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
        // Orders that have been updated and last update was within 10 hours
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
        // Orders that have been updated but last update was more than 10 hours ago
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
      const keyword = escapeRegex(merged.query.trim());
      matchStage.$or = [
        { "customer.name": { $regex: keyword, $options: "i" } },
        { "customer.phone": { $regex: keyword, $options: "i" } },
        { "customer.alternative_phone": { $regex: keyword, $options: "i" } },
        { invoice_id: { $regex: keyword, $options: "i" } },
        { shipping_address: { $regex: keyword, $options: "i" } },
      ];
    }
    // console.log("🚀 Merged Parameters:", merged);
    // console.log("🚀 Final Match Stage:", JSON.stringify(matchStage, null, 2));
    // console.log(
    //   "🚀 Order Status Filter:",
    //   merged.ref,
    //   "->",
    //   matchStage.order_status
    // );
    // console.log("🚀 Order Source Filter Debug:", {
    //   orderSourceParam: merged.orderSource,
    //   orderSourceInMatchStage: matchStage.order_source,
    // });

    // Pagination
    const page = Number(merged.page) || 1;
    const limit = Number(merged.limit) || 10;
    const skip = (page - 1) * limit;

    // Build aggregation pipeline with early filtering for better performance
    const pipeline: any[] = [];

    // Apply basic filters FIRST to reduce document count before expensive lookups
    const earlyFilters: any = {};
    Object.keys(matchStage).forEach((key) => {
      if (key !== "$or") {
        earlyFilters[key] = matchStage[key];
      }
    });

    if (Object.keys(earlyFilters).length > 0) {
      pipeline.push({ $match: earlyFilters });
    }

    pipeline.push(
      // Optimized customer lookup - removed expensive order stats calculation
      // Use pre-calculated fields from customer document for better performance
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
                email: 1,
                address: 1,
                customer_tag: 1,
                total_order: 1,
                total_completed_order: 1,
                // Use existing fields instead of calculating on-the-fly
                completed_orders: { $ifNull: ["$total_completed_order", 0] },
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
      },

      // Early filtering for basic fields to reduce pipeline load
      // Order source filtering MUST be applied before order source lookup
      ...(merged.orderSource
        ? [
            {
              $match: {
                order_source: {
                  $in: merged.orderSource.split(",").map((id: string) => {
                    try {
                      return new mongoose.Types.ObjectId(id);
                    } catch {
                      console.log(
                        "🚨 Failed to convert order source ID to ObjectId in early stage:",
                        id
                      );
                      return id;
                    }
                  }),
                },
              },
            },
          ]
        : []),

      // Optimized order items lookup - only load if productIds filter is active
      ...(!merged.productIds
        ? [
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
                                  images: { $slice: ["$images", 1] }, // Only first image
                                  regular_price: 1,
                                  special_price: 1,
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
                            special_price: 1,
                            regular_price: 1,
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
                      product_variant_id: 1,
                    },
                  },
                  { $limit: 5 }, // Limit items per order for list view - reduced for performance
                ],
              },
            },
          ]
        : [
            // Full lookup when filtering by product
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
                ],
              },
            },
          ]),

      // Enhanced staff_note lookup with date filtering support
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
                ...(merged.noteAddedAtFrom || merged.noteAddedAtTo
                  ? {
                      createdAt: {
                        $gte: merged.noteAddedAtFrom
                          ? parseDate(merged.noteAddedAtFrom, new Date(0))
                          : new Date(0),
                        $lte: merged.noteAddedAtTo
                          ? parseDate(merged.noteAddedAtTo, new Date())
                          : new Date(),
                      },
                    }
                  : {}),
              },
            },
            {
              $sort: { createdAt: -1 }, // Sort by latest note
            },
            {
              $limit: 1, // Get only the latest staff note
            },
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
          preserveNullAndEmptyArrays: true, // Keep orders without staff notes
        },
      },

      // Add note existence filter if note date range is specified
      ...(merged.noteAddedAtFrom || merged.noteAddedAtTo
        ? [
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
                  { $limit: 1 }, // Just check existence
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
            },
          ]
        : [])

      // REMOVED: Activity log lookup - expensive and not needed for list view
      // Can be fetched separately on-demand when viewing order details
    );

    // Add product filtering if productIds is provided
    if (merged.productIds) {
      const productIds = merged.productIds
        .split(",")
        .map((id) => new mongoose.Types.ObjectId(id.trim()));

      pipeline.push({
        $match: {
          "items.product_variant_id.product_id._id": { $in: productIds },
        },
      });
    }

    // Add other lookups (move assigned_to $lookup/$unwind after $match for correct filtering)
    pipeline.push(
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
      // assigned_to $lookup and $unwind will be pushed after $match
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
      // Lookup printed_by admin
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
      // Lookup payment gateway method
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
      }
    );

    // Note: Courier success rate filter is applied after fetching actual courier history
    // This is done post-aggregation for accurate filtering based on real courier data

    // Add customer level filter if specified
    if (merged.customerLevel && merged.customerLevel !== "all") {
      const levelFilter = parseInt(merged.customerLevel);
      pipeline.push({
        $addFields: {
          customer_level: {
            $cond: [
              {
                $and: [
                  { $eq: ["$customer.completed_orders", 0] },
                  { $gte: ["$customer.cancelled_orders", 3] },
                ],
              },
              -1, // Fraud (0 completed, 3+ cancelled)
              {
                $cond: [
                  { $gte: ["$customer.completed_orders", 11] },
                  4, // Platinum
                  {
                    $cond: [
                      { $gte: ["$customer.completed_orders", 6] },
                      3, // Gold
                      {
                        $cond: [
                          {
                            $and: [
                              { $gte: ["$customer.completed_orders", 2] },
                              { $lte: ["$customer.completed_orders", 5] },
                            ],
                          },
                          2, // Silver (2-5 completed)
                          {
                            $cond: [
                              { $eq: ["$customer.completed_orders", 1] },
                              1, // Regular (1 completed)
                              0, // New (0 completed)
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

      // Filter by customer level
      pipeline.push({
        $match: {
          customer_level: levelFilter,
        },
      });
    }

    // Apply search filters that depend on customer lookup
    if (matchStage.$or) {
      pipeline.push({ $match: { $or: matchStage.$or } });
    }

    // assigned_to $lookup and $unwind must come after $match for correct population
    pipeline.push(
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
      }
    );

    // Add facet for both data and count
    pipeline.push({
      $facet: {
        data: [
          { $sort: { createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
        ],
        totalCount: [{ $count: "count" }],
      },
    });

    // Execute aggregation
    // console.log(
    //   "🚀 About to execute aggregation with",
    //   pipeline.length,
    //   "stages"
    // );
    // console.log(
    //   "🔍 FULL AGGREGATION PIPELINE:",
    //   JSON.stringify(pipeline, null, 2)
    // );

    // Debug: Test direct query for order source
    if (merged.orderSource) {
      try {
        const testObjectId = new mongoose.Types.ObjectId(merged.orderSource);
        const directCount = await OrderModel.countDocuments({
          order_source: testObjectId,
        });
        console.log("🧪 Direct count for order_source ObjectId:", directCount);

        const directCountString = await OrderModel.countDocuments({
          order_source: merged.orderSource,
        });
        console.log(
          "🧪 Direct count for order_source string:",
          directCountString
        );

        const sampleOrders = await OrderModel.find({
          order_source: testObjectId,
        })
          .limit(2)
          .select("order_source invoice_id");
        console.log("🧪 Sample orders with this order_source:", sampleOrders);
      } catch (debugError) {
        console.log("🚨 Debug query error:", debugError);
      }
    }

    let result;
    try {
      result = await OrderModel.aggregate(pipeline);
    } catch (aggregationError) {
      console.error("🚀 Aggregation Error:", aggregationError);
      throw aggregationError;
    }

    const orders = result[0]?.data || [];
    const total = result[0]?.totalCount[0]?.count || 0;

    // console.log("🚀 Aggregation Result:", {
    //   ordersCount: orders.length,
    //   total: total,
    //   hasOrderSourceFilter: !!merged.orderSource,
    // });

    // ⚡ PERFORMANCE OPTIMIZATION: Fetch courier history in optimized batches
    // Use Promise.allSettled to prevent one failure from blocking all fetches
    const ordersWithHistory = await (async () => {
      // Step 1: collect unique phones
      const uniquePhones = Array.from(
        new Set(
          orders.map((o: any) => o.customer?.phone).filter(Boolean) as string[]
        )
      );

      // Step 2: fetch courier history in parallel with controlled concurrency
      const historyMap = new Map<string, any>();
      const batchSize = 20; // Process 20 phones at a time for better performance

      for (let i = 0; i < uniquePhones.length; i += batchSize) {
        const batch = uniquePhones.slice(i, i + batchSize);
        const results = await Promise.allSettled(
          batch.map(async (phone) => {
            const history = await fetchCourierHistory(phone);
            return { phone, history };
          })
        );

        // Store successful results
        results.forEach((result) => {
          if (result.status === "fulfilled" && result.value.history) {
            historyMap.set(result.value.phone, result.value.history);
          }
        });
      }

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

    // Apply courier success rate filter if specified (post-aggregation filtering)
    let filteredOrders = ordersWithHistory;
    let filteredTotal = total;

    if (merged.courierSuccessRate && merged.courierSuccessRate !== "All") {
      const rateFilter = merged.courierSuccessRate;

      filteredOrders = ordersWithHistory.filter((order: any) => {
        const history = order.courier_history;
        if (!history) return false;

        const delivered = history.total_delivered || 0;
        const cancelled = history.total_cancel || 0;
        const totalParcels = delivered + cancelled;

        if (totalParcels === 0) return false;

        const successRate = (delivered / totalParcels) * 100;

        if (rateFilter === "100") {
          return successRate === 100;
        } else if (rateFilter.startsWith("lower-")) {
          const threshold = parseInt(rateFilter.replace("lower-", ""));
          return successRate < threshold;
        } else {
          const threshold = parseInt(rateFilter);
          return successRate >= threshold;
        }
      });

      // When courier success rate filter is applied, we need to update the total
      // to reflect the filtered count for pagination to work correctly
      filteredTotal = filteredOrders.length;
    }

    return createSuccessResponse({
      data: filteredOrders,
      total: filteredTotal,
      page,
      limit,
    });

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
    return handleApiError(error);
  }
}
