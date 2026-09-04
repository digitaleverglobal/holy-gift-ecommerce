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
import { useUserPermissionsStore } from "@/store/user-permission-store";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Console } from "console";
import { AdminModel } from "@/database/models";
import { fetchFraudCheckServer } from "@/lib/fraud-check/serverFetchFraudCheck";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

// Helper function to escape special regex characters
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ⚡ COURIER HISTORY MOVED TO FRONTEND
// fetchCourierHistory has been moved to frontend for better API performance
// See: src/lib/api/courier-history.ts and src/hooks/useCourierHistory.ts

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

    // 🔹 ROLE-BASED ACCESS CONTROL
    // Check if user is super_admin or master_admin to determine access level
    const isSuperAdmin =
      currentUser.role === "superadmin" || currentUser.role === "masteradmin";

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
        "Not super admin user, checking has permission to see all orders.....",
      );

      // check the employee has permission to see all orders
      const user = await AdminModel.findOne({ email: currentUser.email })
        .populate({
          path: "admin_role",
          populate: { path: "permissions", model: "Permission" },
        })
        .exec();

      console.log("🔍 Admin found in DB:", {
        found: !!user,
        hasAdminRole: !!(user as any)?.admin_role,
        permissionsCount: (user as any)?.admin_role?.permissions?.length || 0,
      });

      const hasPermission = (user as any)?.admin_role?.permissions?.find(
        (p: any) => p.permission_code === PERMISSIONS.ORDER.EVERYONE_ALL,
      );

      console.log("✅ Permission check result:", {
        permissionCode: PERMISSIONS.ORDER.EVERYONE_ALL,
        hasPermission: !!hasPermission,
        willFilterByAssignment: !hasPermission,
      });

      if (!hasPermission) {
        matchStage.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
        console.log(
          "🔒 Access Control: Regular admin - only assigned orders visible to user:",
          currentUser._id,
        );
      } else {
        console.log(
          "✅ Access Control: Admin has EVERYONE_ALL permission - all orders visible",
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
          new Date(0),
        );
      if (merged.holdFollowUpTo)
        matchStage.follow_up_date.$lte = parseDate(
          merged.holdFollowUpTo,
          new Date(),
        );
    }
    if (merged.orderTag)
      matchStage.order_tag = {
        $in: merged.orderTag.split(",").map((id: string) => {
          try {
            return new mongoose.Types.ObjectId(id.trim());
          } catch {
            return id;
          }
        }),
      };
    // Order source filtering is now applied early in the pipeline before lookups
    if (merged.orderCourier && merged.orderCourier !== "All Courier")
      matchStage.courier = merged.orderCourier;

    // 🔹 EMPLOYEE FILTER (Only for super_admin)
    // Regular admins can only see their assigned orders (already filtered above)
    // Super admins can filter by specific employee(s) if provided
    if (merged.employee && isSuperAdmin) {
      // Support special token 'unassigned' to fetch orders without assigned_to
      if (merged.employee === "unassigned") {
        // Match documents where assigned_to is missing or null
        matchStage.$or = matchStage.$or || [];
        matchStage.$or.push(
          { assigned_to: { $exists: false } },
          { assigned_to: null },
        );
        console.log("🔍 Super admin filtering: Unassigned orders");
      } else {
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
          new Date(0),
        );
      }
      if (merged.orderStatusAddedAtTo) {
        matchStage.order_status_added_at.$lte = parseDate(
          merged.orderStatusAddedAtTo,
          new Date(),
        );
      }
    }

    if (merged.courierSubmittedAtFrom || merged.courierSubmittedAtTo) {
      matchStage.courier_submitted_at = {};
      if (merged.courierSubmittedAtFrom)
        matchStage.courier_submitted_at.$gte = parseDate(
          merged.courierSubmittedAtFrom,
          new Date(0),
        );
      if (merged.courierSubmittedAtTo)
        matchStage.courier_submitted_at.$lte = parseDate(
          merged.courierSubmittedAtTo,
          new Date(),
        );
    }

    // 🔹 FACEBOOK AD TRACKING FILTERS
    // Support filtering by Facebook ad tracking IDs
    if (merged.fbAdAccountId) {
      matchStage["facebook_tracking.ad_account_id"] = {
        $regex: merged.fbAdAccountId,
        $options: "i",
      };
    }
    if (merged.fbCampaignId) {
      matchStage["facebook_tracking.campaign_id"] = {
        $regex: merged.fbCampaignId,
        $options: "i",
      };
    }
    if (merged.fbAdsetId) {
      matchStage["facebook_tracking.adset_id"] = {
        $regex: merged.fbAdsetId,
        $options: "i",
      };
    }
    if (merged.fbAdId) {
      matchStage["facebook_tracking.ad_id"] = {
        $regex: merged.fbAdId,
        $options: "i",
      };
    }

    // 🎯 SELL TYPE FILTER (Bump vs Cross-sell orders)
    if (merged.sellType && merged.sellType !== "all") {
      console.log("🎯 Applying sell type filter:", merged.sellType);
      if (merged.sellType === "bump") {
        // Filter for bump orders only
        matchStage.is_bump_order = true;
        console.log("✅ Bump filter applied: is_bump_order = true");
      } else if (merged.sellType === "cross") {
        // Filter for cross-sell orders only
        matchStage.has_additional_products = true;
        matchStage.sale_type = { $in: ["cs_sell", "ts_sell"] };
        console.log("✅ Cross-sell filter applied: has_additional_products = true, sale_type in [cs_sell, ts_sell]");
      }
    }

    // Note: Search query filter will be applied after customer lookup in the pipeline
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

    // ⚡ OPTIMIZED PIPELINE: Apply all simple filters FIRST, then expensive lookups AFTER pagination
    const pipeline: any[] = [];

    // 🎯 STEP 1: Apply ALL simple filters first (no lookups needed)
    // This dramatically reduces the number of documents before expensive operations
    const earlyMatchStage: any = {};

    // Copy all filters that don't require lookups
    if (matchStage.order_status)
      earlyMatchStage.order_status = matchStage.order_status;
    if (matchStage.payment_status)
      earlyMatchStage.payment_status = matchStage.payment_status;
    if (matchStage.is_duplicate !== undefined)
      earlyMatchStage.is_duplicate = matchStage.is_duplicate;
    if (matchStage.createdAt) earlyMatchStage.createdAt = matchStage.createdAt;
    if (matchStage.follow_up_date)
      earlyMatchStage.follow_up_date = matchStage.follow_up_date;
    if (matchStage.order_tag) earlyMatchStage.order_tag = matchStage.order_tag;
    if (matchStage.courier) earlyMatchStage.courier = matchStage.courier;
    if (matchStage.assigned_to)
      earlyMatchStage.assigned_to = matchStage.assigned_to;
    if (matchStage.$or && matchStage.assigned_to === undefined)
      earlyMatchStage.$or = matchStage.$or; // unassigned filter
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
    if (matchStage.$expr) earlyMatchStage.$expr = matchStage.$expr; // Progress status filter
    // Sell type filters (early - before lookup)
    if (matchStage.is_bump_order !== undefined)
      earlyMatchStage.is_bump_order = matchStage.is_bump_order;
    if (matchStage.has_additional_products !== undefined)
      earlyMatchStage.has_additional_products = matchStage.has_additional_products;
    if (matchStage.sale_type) earlyMatchStage.sale_type = matchStage.sale_type;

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

    // Facebook tracking filters (early - before lookup)
    if (merged.fbAdAccountId) {
      earlyMatchStage["facebook_tracking.ad_account_id"] = {
        $regex: merged.fbAdAccountId,
        $options: "i",
      };
    }
    if (merged.fbCampaignId) {
      earlyMatchStage["facebook_tracking.campaign_id"] = {
        $regex: merged.fbCampaignId,
        $options: "i",
      };
    }
    if (merged.fbAdsetId) {
      earlyMatchStage["facebook_tracking.adset_id"] = {
        $regex: merged.fbAdsetId,
        $options: "i",
      };
    }
    if (merged.fbAdId) {
      earlyMatchStage["facebook_tracking.ad_id"] = {
        $regex: merged.fbAdId,
        $options: "i",
      };
    }

    // Apply early filters if any exist
    if (Object.keys(earlyMatchStage).length > 0) {
      pipeline.push({ $match: earlyMatchStage });
      console.log(
        "✅ Applied early filters:",
        Object.keys(earlyMatchStage).join(", "),
      );
    }

    // 🎯 STEP 2: Lightweight customer lookup (only for search functionality or customer level filter)
    // Only do this if search is active, or customer level filter is needed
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
      );
    }

    // 🎯 STEP 3: Apply search filter (requires customer data)
    if (merged.query) {
      const keyword = escapeRegex(merged.query.trim());

      // Support searching with +880 prefix by normalizing phone numbers
      // Remove +880 prefix if present in search query
      const normalizedKeyword = keyword.replace(/^\+?880/, "");

      pipeline.push({
        $match: {
          $or: [
            { "customer.name": { $regex: keyword, $options: "i" } },
            { "customer.phone": { $regex: keyword, $options: "i" } },
            { "customer.phone": { $regex: normalizedKeyword, $options: "i" } }, // Match without +880
            {
              "customer.alternative_phone": { $regex: keyword, $options: "i" },
            },
            {
              "customer.alternative_phone": {
                $regex: normalizedKeyword,
                $options: "i",
              },
            }, // Match without +880
            { invoice_id: { $regex: keyword, $options: "i" } },
            { shipping_address: { $regex: keyword, $options: "i" } },
          ],
        },
      });
    }

    // 🎯 STEP 4: Product variant filter (only if productIds provided - requires items lookup)
    // Note: productIds now contains variant IDs, not root product IDs
    if (merged.productIds) {
      const variantIds = merged.productIds
        .split(",")
        .map((id) => new mongoose.Types.ObjectId(id.trim()));

      // Early filter: match orders that have items with the selected variant IDs
      // This is more efficient than doing a lookup first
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

      // Remove the items field after filtering to avoid carrying it through the pipeline
      pipeline.push({
        $project: {
          items: 0,
        },
      });
    }

    // 🎯 STEP 5: Customer level filter (if specified)
    if (merged.customerLevel && merged.customerLevel !== "all") {
      const levelFilter = parseInt(merged.customerLevel);

      // Ensure customer is loaded if not already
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
        );
      }

      pipeline.push(
        {
          $addFields: {
            customer_level: {
              $cond: [
                {
                  $and: [
                    {
                      $eq: [
                        { $ifNull: ["$customer.total_completed_order", 0] },
                        0,
                      ],
                    },
                    {
                      $gte: [{ $ifNull: ["$customer.cancelled_orders", 0] }, 3],
                    },
                  ],
                },
                -1, // Fraud
                {
                  $cond: [
                    {
                      $gte: [
                        { $ifNull: ["$customer.total_completed_order", 0] },
                        11,
                      ],
                    },
                    4, // Platinum
                    {
                      $cond: [
                        {
                          $gte: [
                            { $ifNull: ["$customer.total_completed_order", 0] },
                            6,
                          ],
                        },
                        3, // Gold
                        {
                          $cond: [
                            {
                              $and: [
                                {
                                  $gte: [
                                    {
                                      $ifNull: [
                                        "$customer.total_completed_order",
                                        0,
                                      ],
                                    },
                                    2,
                                  ],
                                },
                                {
                                  $lte: [
                                    {
                                      $ifNull: [
                                        "$customer.total_completed_order",
                                        0,
                                      ],
                                    },
                                    5,
                                  ],
                                },
                              ],
                            },
                            2, // Silver
                            {
                              $cond: [
                                {
                                  $eq: [
                                    {
                                      $ifNull: [
                                        "$customer.total_completed_order",
                                        0,
                                      ],
                                    },
                                    1,
                                  ],
                                },
                                1, // Regular
                                0, // New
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
        },
        {
          $match: {
            customer_level: levelFilter,
          },
        },
      );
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
        },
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
                // Lookup variant attributes
                {
                  $lookup: {
                    from: "variantattributes",
                    let: { variantId: "$product_variant_id._id" },
                    pipeline: [
                      {
                        $match: {
                          $expr: { $eq: ["$variant_id", "$$variantId"] },
                        },
                      },
                      {
                        $lookup: {
                          from: "attributes",
                          localField: "attribute_id",
                          foreignField: "_id",
                          as: "attribute_id",
                          pipeline: [
                            {
                              $project: {
                                attribute_name: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $unwind: {
                          path: "$attribute_id",
                          preserveNullAndEmptyArrays: true,
                        },
                      },
                      {
                        $lookup: {
                          from: "attributeitems",
                          localField: "attribute_item_id",
                          foreignField: "_id",
                          as: "attribute_item_id",
                          pipeline: [
                            {
                              $project: {
                                item_name: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $unwind: {
                          path: "$attribute_item_id",
                          preserveNullAndEmptyArrays: true,
                        },
                      },
                      {
                        $project: {
                          _id: 1,
                          attribute_name: "$attribute_id.attribute_name",
                          item_name: "$attribute_item_id.item_name",
                        },
                      },
                    ],
                    as: "attributes",
                  },
                },
                // Woo/custom order items retain immutable snapshots even when
                // no internal ProductVariant mapping exists. Adapt those
                // snapshots to the table's existing populated-variant shape.
                {
                  $set: {
                    product_variant_id: {
                      $ifNull: [
                        "$product_variant_id",
                        {
                          SKU: { $ifNull: ["$sku_snapshot", ""] },
                          special_price: "$unit_price",
                          regular_price: "$unit_price",
                          stock: null,
                          image_url: {
                            $cond: [
                              { $ifNull: ["$image_snapshot", false] },
                              ["$image_snapshot"],
                              [],
                            ],
                          },
                          product_id: {
                            title: {
                              $ifNull: [
                                "$product_title_snapshot",
                                "External store item",
                              ],
                            },
                            images: {
                              $cond: [
                                { $ifNull: ["$image_snapshot", false] },
                                ["$image_snapshot"],
                                [],
                              ],
                            },
                          },
                        },
                      ],
                    },
                  },
                },
                {
                  $project: {
                    quantity: 1,
                    unit_price: 1,
                    subtotal: 1,
                    grand_total: 1,
                    product_variant_id: 1,
                    attributes: 1,
                    product_title_snapshot: 1,
                    sku_snapshot: 1,
                    image_snapshot: 1,
                    selected_attributes_snapshot: 1,
                    mapping_status: 1,
                  },
                },
                { $limit: 5 }, // Limit items per order
              ],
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
                $ifNull: [
                  "$customer_full",
                  {
                    _id: {
                      $ifNull: ["$customer_snapshot.external_customer_id", ""],
                    },
                    name: {
                      $ifNull: ["$customer_snapshot.name", "Guest customer"],
                    },
                    phone: { $ifNull: ["$customer_snapshot.phone", ""] },
                    email: { $ifNull: ["$customer_snapshot.email", ""] },
                    completed_orders: 0,
                    cancelled_orders: 0,
                    total_completed_order: 0,
                    total_order: 0,
                    is_snapshot: true,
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
    try {
      result = await OrderModel.aggregate(pipeline);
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
    const transformedOrders = orders.map((order: any) => {
      // Debug: Log bump order fields for first few orders
      if (orders.indexOf(order) < 3) {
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
      if (orders.indexOf(order) < 3) {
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

    return createSuccessResponse({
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
