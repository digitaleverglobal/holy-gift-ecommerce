import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { OrderDetailsPage } from "@/features/admin/order-details/components/OrderDetailsPage";
import { fetchOrderDetails } from "@/features/admin/order-details/lib/fetchOrderDetails";
import { fetchOrderSources } from "@/features/admin/order-details/lib/fetchOrderSources";
import { fetchCustomerTags } from "@/features/admin/order-details/lib/fetchCustomerTags";
import { fetchOrderTags } from "@/features/admin/order-details/lib/fetchOrderTags";
import React from "react";
import { getAllPaymentsByOrderId } from "@/features/admin/order-details/server/adjustPaymentOnAddPayment";
import { getEmployeeActivityByOrderId } from "@/features/admin/order-details/server/employeeActivity";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { getCancelReasons } from "@/features/admin/order-details/server/getCancelReasons";

// Fetch all dropdown data
async function fetchAllDropdownData() {
  try {
    const [orderSources, customerTags, orderTags] = await Promise.all([
      fetchOrderSources(),
      fetchCustomerTags(),
      fetchOrderTags(),
    ]);

    return {
      orderSources,
      customerTags,
      orderTags,
    };
  } catch (error) {
    console.error("Error fetching dropdown data:", error);
    // Return empty arrays as fallback
    return {
      orderSources: [],
      customerTags: [],
      orderTags: [],
      payments: [],
    };
  }
}

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;

  try {
    // Fetch order details and dropdown data concurrently
    const [
      orderData,
      dropdownData,
      paymentHistory,
      employeeActivity,
      invoiceSettings,
      cancelReasons,
    ] = await Promise.all([
      fetchOrderDetails(id),
      fetchAllDropdownData(),
      getAllPaymentsByOrderId(id), // If payment history is needed separately
      getEmployeeActivityByOrderId(id),
      getOrCreateInvoiceSettings(),
      getCancelReasons(),
    ]);
    // Handle case where order is not found
    if (!orderData) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-red-600">Order Not Found</h2>
            <p className="mt-2 text-gray-600">
              The order with ID "{id}" could not be found.
            </p>
          </div>
        </div>
      );
    }

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Orders", href: "/admin/order-management" },
      { label: "Order Details", href: "" },
    ];

    // Normalize employeeActivity to always have data: IActivity[]
    const normalizedEmployeeActivity =
      employeeActivity && employeeActivity.success
        ? employeeActivity
        : {
            success: false,
            data: [],
            message: (employeeActivity as any)?.error || "Unknown error",
          };
    return (
      <div>
        <Breadcrumbs items={breadcrumbsItems} />
        <OrderDetailsPage
          orderId={id}
          dropdownData={dropdownData}
          orderData={orderData}
          paymentHistory={paymentHistory}
          employeeActivity={normalizedEmployeeActivity}
          invoiceSettings={invoiceSettings.data}
          cancelReasons={cancelReasons.data || []}
        />
      </div>
    );
  } catch (error) {
    console.error("Page error:", error);

    // Handle authentication errors specifically
    if (error instanceof Error && error.message.includes("Unauthorized")) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-yellow-600">
              Authentication Required
            </h2>
            <p className="mt-2 text-gray-600">
              Please log in to view order details.
            </p>
          </div>
        </div>
      );
    }

    // Handle authorization/permission errors
    if (error instanceof Error && error.message.includes("permission")) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-red-600">Access Denied</h2>
            <p className="mt-2 text-gray-600">{error.message}</p>
            <p className="mt-4 text-sm text-gray-500">
              Please contact your administrator if you believe you should have
              access to this order.
            </p>
          </div>
        </div>
      );
    }

    // Generic error page
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">
            Error Loading Order
          </h2>
          <p className="mt-2 text-gray-600">
            Unable to load order details. Please try again.
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Error: {error instanceof Error ? error.message : "Unknown error"}
          </p>
        </div>
      </div>
    );
  }
};

export default page;
