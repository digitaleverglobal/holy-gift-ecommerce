import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/database/models";
import IncompleteOrderPage from "@/features/admin/order-management/incomplete-order/components/IncompleteOrderPage";
import { incompleteOrderQueryKeysName } from "@/features/admin/order-management/incomplete-order/utils/constants";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { cookies } from "next/headers";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Order Management - Incomplete Orders",
  description: "Manage and view all orders in the admin panel.",
};

// Mirror of the client-side filter store defaults (incomplete-filter-store.ts)
const DEFAULT_STATUS = "new";
const getDefaultDateRange = () => {
  const formatLocalDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { from: formatLocalDate(from), to: formatLocalDate(to) };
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

  // Apply default filters server-side via redirect so the URL reflects them and
  // the first data fetch is already filtered (the API only applies a filter
  // when the param is present). This doesn't depend on client-side JS.
  if (!resolvedSearchParams.status) {
    const params = new URLSearchParams();
    for (const key of incompleteOrderQueryKeysName) {
      const value = resolvedSearchParams[key];
      if (value === undefined) continue;
      params.set(key, Array.isArray(value) ? value.join(",") : String(value));
    }
    const defaults = getDefaultDateRange();
    if (!params.get("from")) params.set("from", defaults.from);
    if (!params.get("to")) params.set("to", defaults.to);
    params.set("status", DEFAULT_STATUS);
    redirect(`?${params.toString()}`);
  }

  // Fetch all required data
  const data = await fetchOrdersData(resolvedSearchParams);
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
        stats={data?.stats}
      />
    </StrictUserPermissionsWrapper>
  );
}
