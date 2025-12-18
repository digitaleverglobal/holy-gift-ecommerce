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

        // Employee filter (only for superadmin)
        if (searchParams.employee && userRole === "superadmin") {
          const employeeParam =
            typeof searchParams.employee === "string"
              ? searchParams.employee
              : null;

          if (employeeParam && employeeParam !== "All Employee") {
            matchConditions.assigned_to = new mongoose.Types.ObjectId(
              employeeParam
            );
          }
        }

        // Payment status filter
        if (
          searchParams.paymentStatus &&
          searchParams.paymentStatus !== "all"
        ) {
          matchConditions.payment_status = searchParams.paymentStatus;
        }

        // District filter
        if (searchParams.district && searchParams.district !== "All District") {
          matchConditions.district = searchParams.district;
        }

        // Thana filter
        if (searchParams.thana) {
          matchConditions.thana = searchParams.thana;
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
          matchConditions.is_duplicate_order = true;
        }

        // Search query filter
        if (searchParams.query && typeof searchParams.query === "string") {
          const searchTerm = escapeRegex(searchParams.query);
          matchConditions.$or = [
            { invoice_id: { $regex: searchTerm, $options: "i" } },
            { "customer.name": { $regex: searchTerm, $options: "i" } },
            { "customer.phone": { $regex: searchTerm, $options: "i" } },
            {
              "customer.alternative_phone": {
                $regex: searchTerm,
                $options: "i",
              },
            },
            { shipping_address: { $regex: searchTerm, $options: "i" } },
          ];
        }

        // Order amount filters
        if (searchParams.orderAmountMin || searchParams.orderAmountMax) {
          const min = searchParams.orderAmountMin
            ? Number(searchParams.orderAmountMin)
            : 0;
          const max = searchParams.orderAmountMax
            ? Number(searchParams.orderAmountMax)
            : Infinity;

          if (min > 0 && max < Infinity) {
            matchConditions.grand_total = { $gte: min, $lte: max };
          } else if (min > 0) {
            matchConditions.grand_total = { $gte: min };
          } else if (max < Infinity) {
            matchConditions.grand_total = { $lte: max };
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
