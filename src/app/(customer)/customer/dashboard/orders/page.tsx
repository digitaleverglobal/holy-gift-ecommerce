import { getServerAuthSession } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { getCustomerOrders } from "@/features/customer/orders/lib/api/ordersServer";
import { OrdersList } from "@/features/customer/orders/components/OrdersList";

export default async function OrdersPage() {
  const session = await getServerAuthSession();

  // Check authentication
  if (!session?.user || session.user.role !== "customer") {
    redirect("/login");
  }

  // Fetch orders
  const ordersResponse = await getCustomerOrders();

  if (!ordersResponse.success) {
    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
          <p className="text-gray-600 mt-1">Track and manage your orders</p>
        </div>
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <p className="text-gray-600">Failed to load orders</p>
            <p className="text-sm text-gray-500 mt-1">
              {ordersResponse.message || "Please try again later"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className=" mx-auto px-4 py-4">
        <div className="mb-6 ">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1.5">
            My Orders
          </h1>
          <p className="text-sm text-gray-500">Track and manage your orders</p>
        </div>

        <OrdersList
          orders={ordersResponse.data?.orders || []}
          hasOrdered={ordersResponse.data?.hasOrdered || false}
        />
      </div>
    </div>
  );
}
