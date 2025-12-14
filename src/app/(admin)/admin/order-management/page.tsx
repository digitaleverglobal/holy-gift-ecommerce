import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, ProductModel } from "@/database/models";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import OrderPage from "@/features/admin/order-management/orders/components/OrderPage";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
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
      // API call for orders data
      (async () => {
        try {
          const cookieStore = await cookies();
          const cookieHeader = cookieStore.toString();

          const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${queryString}`;
          const response = await fetch(apiUrl, {
            headers: {
              "Content-Type": "application/json",
              Cookie: cookieHeader,
            },
            cache: "no-store",
            next: { revalidate: 0 }, // Disable caching for real-time data
          });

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

      // Fetch employees - cache and limit to active only
      AdminModel.find({ status: { $ne: "inactive" } })
        .select("name _id")
        .lean(),

      // Fetch products - limit to active products only
      ProductModel.find({ status: "active" })
        .select("title _id")
        .limit(1000)
        .lean(),

      // Fetch order tags - cache
      OrderTagModel.find().select("name _id").lean(),

      // Fetch order sources - cache
      OrderSourceModel.find().select("name _id").lean(),

      // Fetch order status count - role-based filtering with 30-day filter
      (async () => {
        const pipeline: any[] = [];

        // Calculate date 30 days ago
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Build match conditions
        const matchConditions: any = {
          createdAt: { $gte: thirtyDaysAgo },
        };

        // If not superadmin, filter by assigned orders
        if (userRole !== "superadmin" && userId) {
          // check the employee has permission to see all orders

          const user = await AdminModel.findOne({ email: session?.user?.email })
            .populate({
              path: "admin_role",
              populate: { path: "permissions", model: "Permission" },
            })
            .exec();
          // console.log("Current User Permissions:", user?.admin_role?.permissions);

          const hasPermission = user?.admin_role?.permissions.find(
            (p: any) => p.permission_code === PERMISSIONS.ORDER.EVERYONE_ALL
          );
          if (!hasPermission) {
            matchConditions.assigned_to = new mongoose.Types.ObjectId(userId);
          }
        }

        pipeline.push({
          $match: matchConditions,
        });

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
      employees: employees.map((emp: any) => ({
        label: emp?.name as string,
        value: emp._id.toString(),
      })),
      products: products.map((product: any) => ({
        label: product.title,
        value: product._id.toString(),
      })),
      orderTags: orderTags.map((tag: any) => ({
        label: tag.name,
        value: tag._id.toString(),
      })),
      orderSources: orderSources.map((source: any) => ({
        label: source.name,
        value: source._id.toString(),
      })),
      orderStatusCount: orderStatusCount || [],
      invoiceSettings: invoiceSettings.data,
      siteConfig: siteConfig?.data?.site_config || null,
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
