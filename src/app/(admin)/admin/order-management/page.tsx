import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel } from "@/database/models";
import OrderPage from "@/features/admin/order-management/orders/components/OrderPage";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import {
  getCachedEmployees,
  getCachedProducts,
  getCachedOrderTags,
  getCachedOrderSources,
} from "@/lib/cache/order-cache";
import { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { cookies } from "next/headers";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Suspense } from "react";
import { OrderManagementSkeleton } from "@/features/admin/order-management/orders/components/OrderManagementSkeleton";
import { getServerAuthSession } from "@/lib/authOptions";
import mongoose from "mongoose";
import { fetchFraudCheckSystem } from "@/lib/fraud-check/systemFraudCheck";
import { fetchCourierHistory } from "@/lib/api/courier-history";

export const metadata: Metadata = {
  title: "Order Management - Orders",
  description: "Manage and view all orders in the admin panel.",
};

interface OrdersData {
  queryString: string;
  ordersApiData: any;
  employees: { label: string; value: string }[];
  products: { label: string; value: string }[];
  orderTags: { label: string; value: string }[];
  orderSources: { label: string; value: string }[];
  orderStatusCount: { order_status: string; count: number }[];
  invoiceSettings: any;
  siteConfig: any;
}

async function fetchOrdersData(
  searchParams: Record<string, string | string[] | undefined>
): Promise<OrdersData> {
  let queryString = "";
  try {
    // Get session to check user role
    const session = await getServerAuthSession();
    const userRole = session?.user?.role;
    const userId = session?.user?._id;
    const currentUser = session?.user;

    // Connect to database
    await connectToDatabase();

    // Filter and build query parameters
    const params = Object.fromEntries(
      orderManagementQueryKeysName
        .filter((key) => searchParams[key] !== undefined)
        .map((key) => [key, searchParams[key]])
    );

    // Build query string
    queryString = Object.entries(params)
      .map(([key, value]) =>
        Array.isArray(value)
          ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
          : `${key}=${encodeURIComponent(value ?? "")}`
      )
      .join("&");

    // Execute all queries in parallel for better performance
    // Wrap each promise with error handling to prevent Promise.all rejection issues
    const [
      apiResponse,
      employees,
      products,
      orderTags,
      orderSources,
      orderStatusCount,
      invoiceSettings,
      siteConfig,
    ] = await Promise.all([
      // API call for orders data with timeout
      (async () => {
        try {
          const cookieStore = await cookies();
          const cookieHeader = cookieStore.toString();

          const progressive =
            Number(searchParams.limit) > 100 &&
            process.env.ORDER_MANAGEMENT_PROGRESSIVE !== "false";
          const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${queryString}${progressive ? "&view=summary" : ""}`;

          // Add timeout to prevent hanging requests
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

          const response = await fetch(apiUrl, {
            headers: {
              "Content-Type": "application/json",
              Cookie: cookieHeader,
            },
            signal: controller.signal,
            cache: "no-store",
            next: { revalidate: 0 }, // Disable caching for real-time data
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            console.error("API response not OK:", response.status);
            return null;
          }

          return await response.json();
        } catch (error) {
          console.error("Failed to fetch orders data:", error);
          return null;
        }
      })(),

      // Use cached versions for static/semi-static data - with error handling
      getCachedEmployees().catch(() => []),
      getCachedProducts().catch(() => []),
      getCachedOrderTags().catch(() => []),
      getCachedOrderSources().catch(() => []),

      // Fetch order status count - optimized with index hint
      // Apply all current filters EXCEPT ref (order_status) to get accurate counts per status
      (async () => {
        const pipeline: any[] = [];

        // Helper function to escape special regex characters
        const escapeRegex = (str: string): string => {
          return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        };

        // Helper to parse date strings
        const parseDate = (
          dateStr: string | null | undefined,
          fallback: Date
        ) => {
          if (!dateStr) return fallback;
          const d = new Date(dateStr);
          return isNaN(d.getTime()) ? fallback : d;
        };

        // Build match conditions based on ALL filters (except ref/order_status)
        const matchConditions: any = {};

        // Apply date range filter if provided, otherwise use last 30 days
        if (searchParams.from || searchParams.to) {
          const from = parseDate(
            typeof searchParams.from === "string" ? searchParams.from : null,
            new Date(0)
          );
          const to = parseDate(
            typeof searchParams.to === "string" ? searchParams.to : null,
            new Date()
          );
          matchConditions.createdAt = { $gte: from, $lte: to };
        } else {
          // Default: last 30 days
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          matchConditions.createdAt = { $gte: thirtyDaysAgo };
        }

        // Note: Hold follow-up date filter is NOT applied here for status counts
        // This ensures all status counts remain visible regardless of follow-up date filters
        // The follow-up date filter only affects the actual order list API call

        // Role-based filtering
        if (userRole !== "superadmin" && userId) {
          const user = await AdminModel.findOne({ email: session?.user?.email })
            .select("admin_role")
            .populate({
              path: "admin_role",
              select: "permissions",
              populate: {
                path: "permissions",
                select: "permission_code",
                model: "Permission",
              },
            })
            .lean()
            .exec();

          const hasPermission = (user as any)?.admin_role?.permissions?.some(
            (p: any) => p.permission_code === PERMISSIONS.ORDER.EVERYONE_ALL
          );

          if (!hasPermission) {
            matchConditions.assigned_to = new mongoose.Types.ObjectId(userId);
          }
        }

        // Employee filter (only for superadmin) - matches route.ts logic exactly
        if (searchParams.employee && userRole === "superadmin") {
          const employeeParam = searchParams.employee;

          // Support special token 'unassigned' to fetch orders without assigned_to
          if (employeeParam === "unassigned") {
            matchConditions.$or = matchConditions.$or || [];
            matchConditions.$or.push(
              { assigned_to: { $exists: false } },
              { assigned_to: null }
            );
          } else if (employeeParam && employeeParam !== "All Employee") {
            // Handle array of employee IDs or single ID
            let assignedToId: any = employeeParam;
            if (Array.isArray(assignedToId)) {
              assignedToId = assignedToId.map((id: string) => {
                try {
                  return new mongoose.Types.ObjectId(id);
                } catch {
                  return id;
                }
              });
              matchConditions.assigned_to = { $in: assignedToId };
            } else {
              try {
                assignedToId = new mongoose.Types.ObjectId(assignedToId);
              } catch {}
              matchConditions.assigned_to = assignedToId;
            }
          }
        }

        // Payment status filter
        if (
          searchParams.paymentStatus &&
          searchParams.paymentStatus !== "all"
        ) {
          matchConditions.payment_status = searchParams.paymentStatus;
        }

        // Order tag filter - convert to ObjectId
        if (searchParams.orderTag) {
          const orderTags =
            typeof searchParams.orderTag === "string"
              ? searchParams.orderTag.split(",")
              : searchParams.orderTag;
          matchConditions.order_tag = {
            $in: orderTags.map((tag: string) => {
              try {
                return new mongoose.Types.ObjectId(tag.trim());
              } catch {
                return tag;
              }
            }),
          };
        }

        // District filter - use regex to match route.ts behavior
        if (searchParams.district && searchParams.district !== "All District") {
          matchConditions.district = {
            $regex: searchParams.district,
            $options: "i",
          };
        }

        // Order source filter
        if (searchParams.orderSource) {
          const orderSourceParam = searchParams.orderSource;
          const sourceArr = Array.isArray(orderSourceParam)
            ? orderSourceParam
            : typeof orderSourceParam === "string"
            ? orderSourceParam.split(",")
            : [orderSourceParam];
          const mapped = sourceArr
            .map((s) => {
              try {
                return new mongoose.Types.ObjectId(s);
              } catch {
                return s;
              }
            })
            .filter(Boolean);
          if (mapped.length === 1) {
            matchConditions.order_source = mapped[0];
          } else if (mapped.length > 1) {
            matchConditions.order_source = { $in: mapped };
          }
        }

        // Thana filter - use regex to match route.ts behavior
        if (searchParams.thana) {
          matchConditions.thana = { $regex: searchParams.thana, $options: "i" };
        }

        // Courier filter
        if (
          searchParams.orderCourier &&
          searchParams.orderCourier !== "All Courier"
        ) {
          matchConditions.courier = searchParams.orderCourier;
        }

        // Courier unlink filter - keeps the tab counts consistent with the list
        if (searchParams.courierUnlinkStatus === "unlinked") {
          matchConditions.courier_unlinked = true;
        } else if (searchParams.courierUnlinkStatus === "never_unlinked") {
          matchConditions.courier_unlinked = { $ne: true };
        }

        // Courier status filter
        if (searchParams.courierStatus) {
          const courierStatuses =
            typeof searchParams.courierStatus === "string"
              ? searchParams.courierStatus.split(",")
              : searchParams.courierStatus;
          matchConditions.courier_status = { $in: courierStatuses };
        }

        // Print status filter
        if (searchParams.printStatus) {
          if (searchParams.printStatus === "printed") {
            matchConditions.is_printed = true;
          } else if (searchParams.printStatus === "not_printed") {
            matchConditions.is_printed = { $ne: true };
          }
        }

        // Duplicate order filter
        if (searchParams.duplicateOrder === "true") {
          matchConditions.is_duplicate = true; // Fixed: was is_duplicate_order, should be is_duplicate
        }

        // Search query filter - trim whitespace to match route.ts
        // NOTE: customer.* fields require a customer lookup before matching.
        let needsCustomerLookupForSearch = false;
        let customerSearchMatch: any = null;
        let deferredOrderOr: any[] = [];
        let deferredCustomerOr: any[] = [];
        if (searchParams.query && typeof searchParams.query === "string") {
          const rawQuery = searchParams.query.trim();
          const searchTerm = escapeRegex(rawQuery);
          const normalizedRaw = rawQuery.replace(/^\+?880/, "");
          const normalizedTerm = escapeRegex(normalizedRaw);

          // Order-level searchable fields (used in deferred combined match)
          deferredOrderOr = [
            { invoice_id: { $regex: searchTerm, $options: "i" } },
            { shipping_address: { $regex: searchTerm, $options: "i" } },
          ];

          // Customer-level searchable fields (require lookup)
          deferredCustomerOr = [
            { "customer.name": { $regex: searchTerm, $options: "i" } },
            { "customer.phone": { $regex: searchTerm, $options: "i" } },
            { "customer.phone": { $regex: normalizedTerm, $options: "i" } },
            {
              "customer.alternative_phone": {
                $regex: searchTerm,
                $options: "i",
              },
            },
            {
              "customer.alternative_phone": {
                $regex: normalizedTerm,
                $options: "i",
              },
            },
          ];

          // Merge order-level conditions into matchConditions only when we won't defer
          // If deferred, we'll apply a combined $or after customer lookup
          needsCustomerLookupForSearch = true;
        }

        // Order amount filters - improved logic to match route.ts
        if (searchParams.orderAmountMin || searchParams.orderAmountMax) {
          matchConditions.grand_total = {};
          if (searchParams.orderAmountMin) {
            const minAmount = parseFloat(searchParams.orderAmountMin as string);
            if (!isNaN(minAmount)) {
              matchConditions.grand_total.$gte = minAmount;
            }
          }
          if (searchParams.orderAmountMax) {
            const maxAmount = parseFloat(searchParams.orderAmountMax as string);
            if (!isNaN(maxAmount)) {
              matchConditions.grand_total.$lte = maxAmount;
            }
          }
        }

        // Progress status filter - matches route.ts logic
        if (
          searchParams.progressStatus &&
          searchParams.progressStatus !== "all"
        ) {
          const now = new Date();
          const currentTime = now.getTime();
          const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

          if (searchParams.progressStatus === "need-action") {
            // Orders where updatedAt equals createdAt (no status changes yet)
            matchConditions.$expr = {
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
          } else if (searchParams.progressStatus === "normal") {
            // Orders that have been updated and last update was within 10 hours
            matchConditions.$expr = {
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
          } else if (searchParams.progressStatus === "poor") {
            // Orders that have been updated but last update was more than 10 hours ago
            matchConditions.$expr = {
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

        // Order status added at filter
        if (
          searchParams.orderStatusAddedAtFrom ||
          searchParams.orderStatusAddedAtTo
        ) {
          matchConditions.order_status_added_at = {};
          if (searchParams.orderStatusAddedAtFrom) {
            matchConditions.order_status_added_at.$gte = parseDate(
              typeof searchParams.orderStatusAddedAtFrom === "string"
                ? searchParams.orderStatusAddedAtFrom
                : null,
              new Date(0)
            );
          }
          if (searchParams.orderStatusAddedAtTo) {
            matchConditions.order_status_added_at.$lte = parseDate(
              typeof searchParams.orderStatusAddedAtTo === "string"
                ? searchParams.orderStatusAddedAtTo
                : null,
              new Date()
            );
          }
        }

        // Courier submitted at filter
        if (
          searchParams.courierSubmittedAtFrom ||
          searchParams.courierSubmittedAtTo
        ) {
          const from = parseDate(
            typeof searchParams.courierSubmittedAtFrom === "string"
              ? searchParams.courierSubmittedAtFrom
              : null,
            new Date(0)
          );
          const to = parseDate(
            typeof searchParams.courierSubmittedAtTo === "string"
              ? searchParams.courierSubmittedAtTo
              : null,
            new Date()
          );
          matchConditions.courier_submitted_at = { $gte: from, $lte: to };
        }

        // Add match stage if there are any conditions
        if (Object.keys(matchConditions).length > 0) {
          // If we need a customer lookup for search, avoid applying the $or early
          // because it may contain order/customer search conditions that require lookup.
          const earlyMatch = { ...matchConditions };
          if (needsCustomerLookupForSearch && earlyMatch.$or) {
            delete earlyMatch.$or;
          }
          if (Object.keys(earlyMatch).length > 0) {
            pipeline.push({ $match: earlyMatch });
          }
        }

        // If search requires customer fields, lookup customer and apply combined match now
        if (needsCustomerLookupForSearch) {
          const combinedOr = [
            ...(deferredCustomerOr || []),
            ...(deferredOrderOr || []),
          ];
          pipeline.push(
            {
              $lookup: {
                from: "customers",
                localField: "customer",
                foreignField: "_id",
                as: "customer",
                pipeline: [
                  { $project: { phone: 1, alternative_phone: 1, name: 1 } },
                ],
              },
            },
            {
              $unwind: { path: "$customer", preserveNullAndEmptyArrays: true },
            },
            {
              $match: combinedOr.length > 0 ? { $or: combinedOr } : {},
            }
          );
        }

        // 🎯 COURIER SUCCESS RATE FILTER (match route.ts behavior)
        // Apply courierSuccessRate by fetching courier history for the current
        // page's unique phone numbers and then filtering orders by those phones.
        if (
          searchParams.courierSuccessRate &&
          searchParams.courierSuccessRate !== "All"
        ) {
          try {
            const page = Number(
              (Array.isArray(searchParams.page)
                ? searchParams.page[0]
                : searchParams.page) || 1
            );
            const limit = Number(
              (Array.isArray(searchParams.limit)
                ? searchParams.limit[0]
                : searchParams.limit) || 10
            );
            const skip = (page - 1) * limit;

            // Build a small pipeline to collect unique phones from the paginated subset
            const phonePipeline: any[] = [];
            if (Object.keys(matchConditions).length > 0) {
              phonePipeline.push({ $match: matchConditions });
            }
            phonePipeline.push(
              { $sort: { createdAt: -1 } },
              { $skip: skip },
              { $limit: limit }
            );

            phonePipeline.push(
              {
                $lookup: {
                  from: "customers",
                  localField: "customer",
                  foreignField: "_id",
                  as: "customer",
                  pipeline: [{ $project: { phone: 1, alternative_phone: 1 } }],
                },
              },
              {
                $unwind: {
                  path: "$customer",
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $project: {
                  phone: "$customer.phone",
                  alternative_phone: "$customer.alternative_phone",
                },
              }
            );

            const phoneDocs = await OrderModel.aggregate(phonePipeline);
            const uniquePhones = Array.from(
              new Set(
                phoneDocs
                  .map((p: any) => p.phone || p.alternative_phone)
                  .filter(Boolean)
              )
            );

            // Fetch courier histories for these phones
            const historyMap = new Map<string, any>();
            await Promise.all(
              uniquePhones.map(async (phone: string) => {
                try {
                  const history = await fetchCourierHistory(phone);
                  if (history?.mobile_number) historyMap.set(phone, history);
                } catch (err) {
                  console.warn(
                    `Failed to fetch courier history for ${phone}:`,
                    err
                  );
                }
              })
            );

            // Parse filter value
            const filterValue = String(searchParams.courierSuccessRate);
            const isLowerThan = filterValue.startsWith("lower-");
            const threshold = parseFloat(
              isLowerThan ? filterValue.replace("lower-", "") : filterValue
            );

            // Build allowed phone set
            const allowedPhones = uniquePhones.filter((phone: string) => {
              const courierHistory = historyMap.get(phone);
              if (!courierHistory) return false;
              const success = courierHistory.total_delivered || 0;
              const failed = courierHistory.total_cancel || 0;
              const total = success + failed;
              if (total === 0) return false;
              const successRate = (success / total) * 100;
              return isLowerThan
                ? successRate < threshold
                : successRate >= threshold;
            });

            if (!allowedPhones.length) {
              // No phones matched the courier success threshold for this page.
              // Return empty result early to avoid extra work.
              return [];
            }

            // Ensure subsequent pipeline stages can filter by customer phone
            pipeline.push(
              {
                $lookup: {
                  from: "customers",
                  localField: "customer",
                  foreignField: "_id",
                  as: "customer",
                  pipeline: [{ $project: { phone: 1, alternative_phone: 1 } }],
                },
              },
              {
                $unwind: {
                  path: "$customer",
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $match: {
                  $or: [
                    { "customer.phone": { $in: allowedPhones } },
                    { "customer.alternative_phone": { $in: allowedPhones } },
                  ],
                },
              }
            );
          } catch (err) {
            console.warn("Failed to apply courierSuccessRate filter:", err);
            // If anything fails, fall back to unfiltered counts
          }
        }

        // 🎯 PRODUCT VARIANT filter (if productIds provided - now contains variant IDs)
        if (searchParams.productIds) {
          const variantIds = (
            typeof searchParams.productIds === "string"
              ? searchParams.productIds.split(",")
              : (searchParams.productIds as string[])
          ).map((id) => new mongoose.Types.ObjectId(id.trim()));

          // Direct lookup and match by variant_id (more efficient)
          pipeline.push(
            {
              $lookup: {
                from: "orderitems",
                localField: "_id",
                foreignField: "order_id",
                as: "items",
              },
            },
            {
              $match: {
                "items.product_variant_id": { $in: variantIds },
              },
            },
            {
              $project: {
                items: 0,
              },
            }
          );
        }

        // If customerLevel filter provided, lookup customer summary and compute customer_level
        if (
          searchParams.customerLevel &&
          searchParams.customerLevel !== "all"
        ) {
          pipeline.push({
            $lookup: {
              from: "customers",
              localField: "customer",
              foreignField: "_id",
              as: "customer",
              pipeline: [
                {
                  $project: {
                    total_completed_order: 1,
                    cancelled_orders: 1,
                  },
                },
              ],
            },
          });

          pipeline.push({
            $unwind: { path: "$customer", preserveNullAndEmptyArrays: true },
          });

          pipeline.push({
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
                        $gte: [
                          { $ifNull: ["$customer.cancelled_orders", 0] },
                          3,
                        ],
                      },
                    ],
                  },
                  -1,
                  {
                    $cond: [
                      {
                        $gte: [
                          { $ifNull: ["$customer.total_completed_order", 0] },
                          11,
                        ],
                      },
                      4,
                      {
                        $cond: [
                          {
                            $gte: [
                              {
                                $ifNull: ["$customer.total_completed_order", 0],
                              },
                              6,
                            ],
                          },
                          3,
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
                              2,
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

          const level = parseInt(String(searchParams.customerLevel));
          if (!isNaN(level)) {
            pipeline.push({ $match: { customer_level: level } });
          }
        }

        // 🎯 NOTE filter (if date range specified)
        if (searchParams.noteAddedAtFrom || searchParams.noteAddedAtTo) {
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
                        $gte: searchParams.noteAddedAtFrom
                          ? parseDate(
                              typeof searchParams.noteAddedAtFrom === "string"
                                ? searchParams.noteAddedAtFrom
                                : null,
                              new Date(0)
                            )
                          : new Date(0),
                        $lte: searchParams.noteAddedAtTo
                          ? parseDate(
                              typeof searchParams.noteAddedAtTo === "string"
                                ? searchParams.noteAddedAtTo
                                : null,
                              new Date()
                            )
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
              $project: { has_staff_note_in_range: 0 },
            }
          );
        }

        // Group by order status and count
        pipeline.push(
          {
            $group: {
              _id: "$order_status",
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              order_status: "$_id",
              count: 1,
            },
          }
        );

        // Execute aggregation
        try {
          return await OrderModel.aggregate(pipeline);
        } catch (err) {
          console.error("Order status count aggregation failed:", err);
          return [];
        }
      })(),

      // Fetch invoice settings - with error handling
      getOrCreateInvoiceSettings().catch((err) => {
        console.error("Failed to fetch invoice settings:", err);
        return { success: false, data: {} as any };
      }),

      // Fetch site config - with error handling
      getCachedSiteConfig().catch((err) => {
        console.error("Failed to fetch site config:", err);
        return null;
      }),
    ]);

    // Transform data for component props
    return {
      queryString,
      ordersApiData: apiResponse,
      employees: employees,
      products: products,
      orderTags: orderTags,
      orderSources: orderSources,
      orderStatusCount: orderStatusCount || [],
      invoiceSettings: invoiceSettings.data,
      siteConfig: siteConfig || null,
    };
  } catch (error) {
    console.error("Error in fetchOrdersData:", error);

    // Return default/fallback data
    return {
      queryString,
      ordersApiData: null,
      employees: [],
      products: [],
      orderTags: [],
      orderSources: [],
      orderStatusCount: [],
      invoiceSettings: null,
      siteConfig: null,
    };
  }
}

// Separate component for the actual data fetching
async function OrdersContent({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  // Fetch all required data
  const {
    queryString,
    ordersApiData,
    employees,
    products,
    orderTags,
    orderSources,
    orderStatusCount,
    invoiceSettings,
    siteConfig,
  } = await fetchOrdersData(searchParams);

  return (
    <OrderPage
      data={ordersApiData?.data?.data || []}
      total={ordersApiData?.data?.total || 0}
      page={ordersApiData?.data?.page || 1}
      orderStatusCount={orderStatusCount}
      employee={employees}
      allProductOptions={products}
      allOrderTag={orderTags}
      allOrderSources={orderSources}
      invoiceSettings={invoiceSettings}
      siteConfig={siteConfig}
      queryString={queryString}
    />
  );
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "All Orders",
      href: "/admin/order-management",
    },
  ];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.ALL}>
      <Breadcrumbs items={breadcrumbsItems} />
      <Suspense fallback={<OrderManagementSkeleton />}>
        <OrdersContent searchParams={resolvedSearchParams} />
      </Suspense>
    </StrictUserPermissionsWrapper>
  );
}
