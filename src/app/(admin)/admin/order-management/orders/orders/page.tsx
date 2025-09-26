import OrderPage from "@/features/admin/order-management/orders/components/OrderPage";
import api from "@/lib/api";
import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Order Management - Orders",
  description: "Manage and view all orders in the admin panel.",
};
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Define default values for all expected keys
  const defaults = {
    from: "",
    to: "",
    page: "1",
    status: "",
    orderSource: "",
    orderTag: "",
    orderCourier: "",
    courierSubmittedAtFrom: "",
    courierSubmittedAtTo: "",
    employee: "",
    courierStatus: "",
    productSlugs: "",
    courierSuccessRate: "",
    paymentStatus: "",
    courierCharged: "",
    district: "",
    duplicateOrder: "false",
    query: "",
    limit: "10",
  };

  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

  // Merge defaults with actual query params
  const params = { ...defaults, ...resolvedSearchParams };

  // Build query string
  const queryString = Object.entries(params)
    .map(([key, value]) =>
      Array.isArray(value)
        ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
        : `${key}=${encodeURIComponent(value)}`
    )
    .join("&");
  // Call the API (use absolute URL if needed)
  const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${queryString}`;
  let data = null;
  try {
    const response = await api.get(apiUrl);
    data = response.data;
  } catch (error) {
    // data = { error: error.message };
  }

  // Render your UI with the fetched data
  return (
    <div>
      <OrderPage
        data={data?.data?.data || []}
        total={data?.data?.total || 0}
        page={data?.data?.page || 1}
      />
    </div>
  );
}
