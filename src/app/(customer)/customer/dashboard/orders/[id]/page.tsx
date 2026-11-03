import { getServerAuthSession } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { getOrderDetails } from "@/features/customer/orders/lib/api/ordersServer";
import { OrderDetailsView } from "@/features/customer/orders/components/OrderDetailsView";
import { notFound } from "next/navigation";
import { getSiteSettings } from "@/lib/site-settings/server";

export default async function OrderDetailsPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerAuthSession();

  // Check authentication
  if (!session?.user || session.user.role !== "customer") {
    redirect("/login");
  }

  // Fetch order details
  const orderResponse = await getOrderDetails(params.id);

  if (!orderResponse.success) {
    if (orderResponse.message === "Order not found") {
      notFound();
    }

    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <p className="text-gray-600">Failed to load order details</p>
            <p className="text-sm text-gray-500 mt-1">
              {orderResponse.message || "Please try again later"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { supportPhone, supportEmail } = await getSiteSettings();

  return (
    <OrderDetailsView
      order={orderResponse.data!.order}
      items={orderResponse.data!.items}
      supportPhone={supportPhone}
      supportEmail={supportEmail}
    />
  );
}
