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

export const metadata: Metadata = {
  title: "Order Management - Orders",
  description: "Manage and view all orders in the admin panel.",
};

interface OrdersData {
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
    const queryString = Object.entries(params)
      .map(([key, value]) =>
        Array.isArray(value)
          ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
          : `${key}=${encodeURIComponent(value ?? "")}`
      )
      .join("&");

    // Execute all queries in parallel for better performance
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

          const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${queryString}`;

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

      // Use cached versions for static/semi-static data
      getCachedEmployees(),
      getCachedProducts(),
      getCachedOrderTags(),
      getCachedOrderSources(),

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

        // Hold follow-up date filter (for hold_follow_up status)
        if (searchParams.holdFollowUpFrom || searchParams.holdFollowUpTo) {
          matchConditions.follow_up_date = {};
          if (searchParams.holdFollowUpFrom) {
            matchConditions.follow_up_date.$gte = parseDate(
              typeof searchParams.holdFollowUpFrom === "string"
                ? searchParams.holdFollowUpFrom
                : null,
              new Date(0)
            );
          }
          if (searchParams.holdFollowUpTo) {
            matchConditions.follow_up_date.$lte = parseDate(
              typeof searchParams.holdFollowUpTo === "string"
                ? searchParams.holdFollowUpTo
                : null,
              new Date()
            );
          }
        }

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

        // Order tag filter
        if (searchParams.orderTag) {
          const orderTags =
            typeof searchParams.orderTag === "string"
              ? searchParams.orderTag.split(",")
              : searchParams.orderTag;
          matchConditions.order_tag = { $in: orderTags };
        }

        // District filter - use regex to match route.ts behavior
        if (searchParams.district && searchParams.district !== "All District") {
          matchConditions.district = {
            $regex: searchParams.district,
            $options: "i",
          };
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
        if (searchParams.query && typeof searchParams.query === "string") {
          const searchTerm = escapeRegex(searchParams.query.trim());
          matchConditions.$or = [
            { "customer.name": { $regex: searchTerm, $options: "i" } },
            { "customer.phone": { $regex: searchTerm, $options: "i" } },
            {
              "customer.alternative_phone": {
                $regex: searchTerm,
                $options: "i",
              },
            },
            { invoice_id: { $regex: searchTerm, $options: "i" } },
            { shipping_address: { $regex: searchTerm, $options: "i" } },
          ];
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
          pipeline.push({
            $match: matchConditions,
          });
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
        return OrderModel.aggregate(pipeline);
      })(),

      // Fetch invoice settings
      getOrCreateInvoiceSettings(),

      // Fetch site config
      getCachedSiteConfig(),
    ]);

    // Transform data for component props
    return {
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
