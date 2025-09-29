import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, ProductModel } from "@/database/models";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import OrderPage from "@/features/admin/order-management/orders/components/OrderPage";
import { orderManagementQueryKeysName } from "@/features/admin/order-management/orders/utils/constant";
import api from "@/lib/api";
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
      orderManagementQueryKeysName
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

    // // Execute all queries in parallel for better performance
    // const [apiResponse, employees, products, orderTags, orderStatusCount] =
    //   await Promise.all([
    //     // API call for orders data
    //     (async () => {
    //       try {
    //         console.time("aggregate");
    //         const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${queryString}`;
    //         const response = await api.get(apiUrl);
    //         console.timeEnd("aggregate");
    //         return response.data;
    //       } catch (error) {
    //         console.error("Failed to fetch orders data:", error);
    //         return null;
    //       }
    //     })(),

    console.log(
      `data url : ${process.env.NEXT_PUBLIC_API_URL}/order-management/incomplete-order`
    );
    const data = await api
      .get(
        `${process.env.NEXT_PUBLIC_API_URL}/order-management/incomplete-order`
      )
      .catch((e) => console.log(`Error from`, e));
    return data?.data;
    //     // Fetch employees
    //     AdminModel.find().select("name _id"),

    //     // Fetch products
    //     ProductModel.find().select("title _id"),

    //     // Fetch order tags
    //     OrderTagModel.find().select("name _id"),

    //     // Fetch order status count
    //     OrderModel.aggregate([
    //       {
    //         $group: {
    //           _id: "$order_status", // group by status
    //           count: { $sum: 1 }, // count orders
    //         },
    //       },
    //       {
    //         $project: {
    //           _id: 0,
    //           order_status: "$_id",
    //           count: 1,
    //         },
    //       },
    //     ]),
    //   ]);

    // // Transform data for component props
    // return {
    //   ordersApiData: apiResponse,
    //   employees: employees.map((emp) => ({
    //     label: emp?.name as string,
    //     value: emp._id.toString(),
    //   })),
    //   products: products.map((product) => ({
    //     label: product.title,
    //     value: product._id.toString(),
    //   })),
    //   orderTags: orderTags.map((tag) => ({
    //     label: tag.name,
    //     value: tag._id.toString(),
    //   })),
    //   orderStatusCount: orderStatusCount || [],
    // };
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
  console.log(data);
  return (
    <div>
      {/* <OrderPage
        data={ordersApiData?.data?.data || []}
        total={ordersApiData?.data?.total || 0}
        page={ordersApiData?.data?.page || 1}
        orderStatusCount={orderStatusCount}
        employee={employees}
        allProductOptions={products}
        allOrderTag={orderTags}
      /> */}
    </div>
  );
}
