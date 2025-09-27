import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, ProductModel } from "@/database/models";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import OrderPage from "@/features/admin/order-management/orders/components/OrderPage";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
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
  await connectToDatabase();
  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

  // Only include keys that are present in resolvedSearchParams
  const params = Object.fromEntries(
    orderManagementQueryKeysName
      .filter((key) => resolvedSearchParams[key] !== undefined)
      .map((key) => [key, resolvedSearchParams[key]])
  );

  // Build query string
  const queryString = Object.entries(params)
    .map(([key, value]) =>
      Array.isArray(value)
        ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
        : `${key}=${encodeURIComponent(value ?? "")}`
    )
    .join("&");
  // Call the API (use absolute URL if needed)

  console.time("aggregate");
  const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${queryString}`;
  let data = null;
  try {
    const response = await api.get(apiUrl);
    data = response.data;
  } catch (error) {
    // data = { error: error.message };
  }
  const employee = await AdminModel.find().select("name _id");
  const allProducts = await ProductModel.find().select("title _id");
  const tag = await OrderTagModel.find().select("name _id");
  const orderStatusCount = await OrderModel.aggregate([
    {
      $group: {
        _id: "$order_status", // group by status
        count: { $sum: 1 }, // count orders
      },
    },
    {
      $project: {
        _id: 0,
        order_status: "$_id",
        count: 1,
      },
    },
  ]);

  return (
    <div>
      <OrderPage
        data={data?.data?.data || []}
        total={data?.data?.total || 0}
        page={data?.data?.page || 1}
        orderStatusCount={orderStatusCount || []}
        employee={employee.map((emp) => ({
          label: emp?.name as string,
          value: emp._id.toString(),
        }))}
        allProductOptions={allProducts.map((product) => ({
          label: product.title,
          value: product._id.toString(),
        }))}
        allOrderTag={[...tag].map((t) => ({
          label: t.name,
          value: t._id.toString(),
        }))}
      />
    </div>
  );
}
