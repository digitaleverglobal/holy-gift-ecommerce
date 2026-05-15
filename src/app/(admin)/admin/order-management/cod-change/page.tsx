import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, ProductModel } from "@/database/models";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import CODChangePage from "@/features/admin/order-management/cod-change/components/CODChangePage";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { cookies } from "next/headers";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export const metadata: Metadata = {
  title: "Order Management - COD Change",
  description: "Manage and view COD change orders in the admin panel.",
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

async function fetchCODChangeOrdersData(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<OrdersData> {
  try {
    // Connect to database
    await connectToDatabase();

    // Filter and build query parameters
    const params = Object.fromEntries(
      orderManagementQueryKeysName
        .filter((key) => searchParams[key] !== undefined)
        .map((key) => [key, searchParams[key]]),
    );

    // Build query string
    const queryString = Object.entries(params)
      .map(([key, value]) =>
        Array.isArray(value)
          ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
          : `${key}=${encodeURIComponent(value ?? "")}`,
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
      // API call for COD change orders data
      (async () => {
        const maxRetries = 2;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          try {
            const cookieStore = await cookies();
            const cookieHeader = cookieStore.toString();

            const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management/cod-change?${queryString}`;

            // Add timeout to prevent hanging requests (must be longer than server timeout)
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 70000); // 70 second timeout (server: 60s + buffer)

            const response = await fetch(apiUrl, {
              headers: {
                "Content-Type": "application/json",
                Cookie: cookieHeader,
              },
              signal: controller.signal,
              cache: "no-store",
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
              console.error("API response not OK:", response.status);
              if (attempt < maxRetries) continue;
              return null;
            }

            return await response.json();
          } catch (error) {
            console.error(
              `Failed to fetch COD change orders data (attempt ${attempt + 1}):`,
              error,
            );
            if (attempt < maxRetries) continue;
            return null;
          }
        }
        return null;
      })(),

      // Fetch employees
      AdminModel.find().select("name _id"),

      // Fetch products
      ProductModel.find().select("title _id"),

      // Fetch order tags
      OrderTagModel.find().select("name _id"),

      // Fetch order sources
      OrderSourceModel.find().select("name _id"),

      // Fetch order status count for COD change orders only (not approved)
      OrderModel.aggregate([
        {
          $match: {
            cod_change: true,
            cod_change_approved: false, // Only unapproved COD changes
          },
        },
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
        },
      ]),

      // Fetch invoice settings
      getOrCreateInvoiceSettings(),

      // Fetch site config
      getCachedSiteConfig(),
    ]);

    // Transform data for component props
    return {
      ordersApiData: apiResponse,
      employees: employees.map((emp) => ({
        label: emp?.name as string,
        value: emp._id.toString(),
      })),
      products: products.map((product) => ({
        label: product.title,
        value: product._id.toString(),
      })),
      orderTags: orderTags.map((tag) => ({
        label: tag.name,
        value: tag._id.toString(),
      })),
      orderSources: orderSources.map((source) => ({
        label: source.name,
        value: source._id.toString(),
      })),
      orderStatusCount: orderStatusCount || [],
      invoiceSettings: invoiceSettings.data,
      siteConfig: siteConfig?.data?.site_config || null,
    };
  } catch (error) {
    console.error("Error in fetchCODChangeOrdersData:", error);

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

export default async function CODChangeOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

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
  } = await fetchCODChangeOrdersData(resolvedSearchParams);

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "COD Change Orders",
      href: "/admin/order-management/cod-change",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.ALL}>
        <Breadcrumbs items={breadcrumbsItems} />
        <CODChangePage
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
      </StrictUserPermissionsWrapper>
    </>
  );
}
