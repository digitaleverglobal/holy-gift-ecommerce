import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/database/models";
import IncompleteOrderPage from "@/features/admin/order-management/incomplete-order/components/IncompleteOrderPage";
import { incompleteOrderQueryKeysName } from "@/features/admin/order-management/incomplete-order/utils/constants";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { cookies } from "next/headers";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order Management - Incomplete Orders",
  description: "Manage and view all orders in the admin panel.",
};

async function fetchOrdersData(
  searchParams: Record<string, string | string[] | undefined>
) {
  try {
    // Connect to database
    await connectToDatabase();

    // // Filter and build query parameters
    const params = Object.fromEntries(
      incompleteOrderQueryKeysName
        .filter((key) => searchParams[key] !== undefined)
        .map((key) => [key, searchParams[key]])
    );

    // // Build query string
    const queryString = Object.entries(params)
      .map(([key, value]) =>
        Array.isArray(value)
          ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
          : `${key}=${encodeURIComponent(value ?? "")}`
      )
      .join("&");

    // Use server-side fetch and forward cookies so NextAuth session cookie is sent
    const cookieStore = await cookies();
    const cookieHeader = cookieStore ? cookieStore.toString() : "";
    const url = `${process.env.NEXT_PUBLIC_API_URL}/order-management/incomplete-order?${queryString}`;

    const headers: any = { "Content-Type": "application/json" };
    if (cookieHeader) headers.Cookie = cookieHeader;

    const resp = await fetch(url, {
      headers,
      // server-side requests should not be cached for admin list
      cache: "no-store",
    });

    if (!resp.ok) {
      console.error("Error fetching incomplete orders, status:", resp.status);
      return null;
    }

    const json = await resp.json();
    console.log("fetchOrdersData incomplete orders response:", json);
    return json?.data;
  } catch (error) {
    console.error("Error in fetchOrdersData:", error);

    // Return default/fallback data
    return {
      ordersApiData: null,
      employees: [],
      products: [],
      orderTags: [],
      orderStatusCount: [],
    };
  }
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

  // Fetch all required data
  const data = await fetchOrdersData(resolvedSearchParams);
  console.log("OrdersPage fetched data:", data);
  const employees = (await AdminModel.find().select("name _id")).map((emp) => ({
    label: emp?.name as string,
    value: emp._id.toString(),
  }));
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "All Orders",
      href: "",
    },
  ];
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.INCOMPLETE_ORDER.VIEW}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <IncompleteOrderPage
        data={data?.data || []}
        page={data?.pagination?.page || 1}
        total={data?.pagination?.total || 0}
        employee={employees}
      />
    </StrictUserPermissionsWrapper>
  );
}
