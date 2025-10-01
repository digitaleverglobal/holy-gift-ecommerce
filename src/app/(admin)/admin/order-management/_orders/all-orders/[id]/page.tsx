import OrderDetailsPage from "@/features/admin/orders/components/order-details/OrderDetailsPage";
import { getOrderDetailsServer } from "@/features/admin/orders/lib/api/getOrderDetailsServer";
import {
  getOrderTagsServer,
  getCustomerTagsServer,
  getOrderSourcesServer,
} from "@/features/admin/orders/lib/api/getOrderTagsServer";

interface OrderDetailsPageProps {
  params: {
    id: string;
  };
}

const page = async ({ params }: OrderDetailsPageProps) => {
  try {
    // Fetch all required data in parallel
    const [
      orderResponse,
      orderTagsResponse,
      customerTagsResponse,
      orderSourcesResponse,
    ] = await Promise.all([
      getOrderDetailsServer(params.id),
      getOrderTagsServer(),
      getCustomerTagsServer(),
      getOrderSourcesServer(),
    ]);

    if (!orderResponse.status || !orderResponse.data) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Order not found
            </h2>
            <p className="text-gray-600">
              {orderResponse.message ||
                "The order you are looking for does not exist."}
            </p>
          </div>
        </div>
      );
    }

    const additionalData = {
      orderTags: orderTagsResponse.data || [],
      customerTags: customerTagsResponse.data || [],
      orderSources: orderSourcesResponse.data || [],
    };

    return (
      <div>
        <OrderDetailsPage
          orderDetails={orderResponse.data}
          additionalData={additionalData}
        />
      </div>
    );
  } catch (error) {
    console.error("Error loading order details page:", error);
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Error loading order
          </h2>
          <p className="text-gray-600">
            There was an error loading the order details. Please try again.
          </p>
        </div>
      </div>
    );
  }
};

export default page;
