import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { CODChangeDetailsPage } from "@/features/admin/cod-change-details/components/CODChangeDetailsPage";
import { fetchOrderDetails } from "@/features/admin/order-details/lib/fetchOrderDetails";
import { fetchOrderSources } from "@/features/admin/order-details/lib/fetchOrderSources";
import { fetchCustomerTags } from "@/features/admin/order-details/lib/fetchCustomerTags";
import { fetchOrderTags } from "@/features/admin/order-details/lib/fetchOrderTags";
import React from "react";
import { getAllPaymentsByOrderId } from "@/features/admin/order-details/server/adjustPaymentOnAddPayment";
import { getEmployeeActivityByOrderId } from "@/features/admin/order-details/server/employeeActivity";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { getCancelReasons } from "@/features/admin/order-details/server/getCancelReasons";
import { cookies } from "next/headers";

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

// Fetch COD change order details
async function fetchCODChangeOrderDetails(id: string) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management/cod-change/${id}`;
    const response = await fetch(apiUrl, {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("API response not OK:", response.status);
      return null;
    }

    const result = await response.json();
    return result.success ? result.data : null;
  } catch (error) {
    console.error("Failed to fetch COD change order details:", error);
    return null;
  }
}

const CODChangeOrderDetailsPageRoute = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;

  try {
    // Fetch order details and dropdown data concurrently
    const [
      codOrderData,
      dropdownData,
      paymentHistory,
      employeeActivity,
      invoiceSettings,
      cancelReasons,
    ] = await Promise.all([
      fetchCODChangeOrderDetails(id),
      fetchAllDropdownData(),
      getAllPaymentsByOrderId(id),
      getEmployeeActivityByOrderId(id),
      getOrCreateInvoiceSettings(),
      getCancelReasons(),
    ]);

    // Handle case where order is not found
    if (!codOrderData) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-red-600">
              COD Change Order Not Found
            </h2>
            <p className="mt-2 text-gray-600">
              The COD change order with ID "{id}" could not be found.
            </p>
          </div>
        </div>
      );
    }

    // Verify this is a COD change order
    if (!codOrderData.cod_change) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-yellow-600">
              Invalid Order
            </h2>
            <p className="mt-2 text-gray-600">
              This order is not marked for COD change.
            </p>
          </div>
        </div>
      );
    }

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      {
        label: "COD Change Orders",
        href: "/admin/order-management/cod-change",
      },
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

    // Transform COD order data to match IOrderDetailsResponse structure
    const transformedOrderData = {
      ...codOrderData,
      id: codOrderData._id,
      invoiceId: codOrderData.invoice_id,
      status: codOrderData.order_status,
      createdAt: codOrderData.createdAt,
      updatedAt: codOrderData.updatedAt,
      shippingAddress: {
        name: codOrderData.customer?.name || "",
        mobile: codOrderData.customer?.phone || "",
        alternativeNumber: codOrderData.customer?.alternative_phone,
        email: codOrderData.customer?.email,
        address: codOrderData.shipping_address || "",
        district: codOrderData.district || "",
        thana: codOrderData.thana || "",
        orderTag: codOrderData.order_tag?._id,
        customerTag: codOrderData.customer_tag?._id,
        orderSource: codOrderData.order_source?._id,
      },
      products:
        codOrderData.items?.map((item: any) => ({
          id: item._id,
          name: item.product_variant_id?.product_id?.title || "Unknown Product",
          image:
            item.product_variant_id?.image_url ||
            item.product_variant_id?.product_id?.images?.[0] ||
            "https://placehold.co/400x400/png?text=No+Image",
          variant: item.product_variant_id?.SKU || "No SKU",
          unitPrice: item.unit_price || 0,
          quantity: item.quantity || 0,
          discount: 0,
          discountPercentage: 0,
          subtotal: item.subtotal || 0,
          subTotal: item.subtotal || 0,
          returnQuantity: item.return_quantity || 0,
          returnStatus: item.return_status || "none",
        })) || [],
      orderSummary: {
        subTotal: codOrderData.subtotal || 0,
        shippingCharge: codOrderData.shipping_charge || 0,
        discountAmount: codOrderData.discount_amount || 0,
        grandTotal: codOrderData.grand_total || 0,
        paidAmount: codOrderData.paid_amount || 0,
        dueAmount: codOrderData.due_amount || 0,
        paymentMethod: codOrderData.payment_method?.title || "COD",
      },
      pricing: {
        subtotal: codOrderData.subtotal || 0,
        shippingCharge: codOrderData.shipping_charge || 0,
        discount: codOrderData.discount_amount || 0,
        grandTotal: codOrderData.grand_total || 0,
        paidAmount: codOrderData.paid_amount || 0,
        dueAmount: codOrderData.due_amount || 0,
      },
      courierSuccessRate: codOrderData.courier_history
        ? [
            {
              courierName: "Pathao",
              total: codOrderData.courier_history.apis.Pathao.total_parcels,
              success:
                codOrderData.courier_history.apis.Pathao
                  .total_delivered_parcels,
              failed:
                codOrderData.courier_history.apis.Pathao
                  .total_cancelled_parcels,
              successRate:
                codOrderData.courier_history.apis.Pathao.total_parcels > 0
                  ? Math.round(
                      (codOrderData.courier_history.apis.Pathao
                        .total_delivered_parcels /
                        codOrderData.courier_history.apis.Pathao
                          .total_parcels) *
                        100
                    )
                  : 0,
              color: "green",
            },
            {
              courierName: "Steadfast",
              total: codOrderData.courier_history.apis.Steadfast.total_parcels,
              success:
                codOrderData.courier_history.apis.Steadfast
                  .total_delivered_parcels,
              failed:
                codOrderData.courier_history.apis.Steadfast
                  .total_cancelled_parcels,
              successRate:
                codOrderData.courier_history.apis.Steadfast.total_parcels > 0
                  ? Math.round(
                      (codOrderData.courier_history.apis.Steadfast
                        .total_delivered_parcels /
                        codOrderData.courier_history.apis.Steadfast
                          .total_parcels) *
                        100
                    )
                  : 0,
              color: "yellow",
            },
            {
              courierName: "RedX",
              total: codOrderData.courier_history.apis.RedX.total_parcels,
              success:
                codOrderData.courier_history.apis.RedX.total_delivered_parcels,
              failed:
                codOrderData.courier_history.apis.RedX.total_cancelled_parcels,
              successRate:
                codOrderData.courier_history.apis.RedX.total_parcels > 0
                  ? Math.round(
                      (codOrderData.courier_history.apis.RedX
                        .total_delivered_parcels /
                        codOrderData.courier_history.apis.RedX.total_parcels) *
                        100
                    )
                  : 0,
              color:
                codOrderData.courier_history.apis.RedX.total_parcels > 0
                  ? codOrderData.courier_history.apis.RedX.total_parcels > 0 &&
                    (codOrderData.courier_history.apis.RedX
                      .total_delivered_parcels /
                      codOrderData.courier_history.apis.RedX.total_parcels) *
                      100 >
                      80
                    ? "green"
                    : (codOrderData.courier_history.apis.RedX
                        .total_delivered_parcels /
                        codOrderData.courier_history.apis.RedX.total_parcels) *
                        100 >
                      50
                    ? "yellow"
                    : "red"
                  : "red",
            },
            {
              courierName: "Paperfly",
              total: codOrderData.courier_history.apis.Paperfly.total_parcels,
              success:
                codOrderData.courier_history.apis.Paperfly
                  .total_delivered_parcels,
              failed:
                codOrderData.courier_history.apis.Paperfly
                  .total_cancelled_parcels,
              successRate:
                codOrderData.courier_history.apis.Paperfly.total_parcels > 0
                  ? Math.round(
                      (codOrderData.courier_history.apis.Paperfly
                        .total_delivered_parcels /
                        codOrderData.courier_history.apis.Paperfly
                          .total_parcels) *
                        100
                    )
                  : 0,
              color:
                codOrderData.courier_history.apis.Paperfly.total_parcels > 0
                  ? codOrderData.courier_history.apis.Paperfly.total_parcels >
                      0 &&
                    (codOrderData.courier_history.apis.Paperfly
                      .total_delivered_parcels /
                      codOrderData.courier_history.apis.Paperfly
                        .total_parcels) *
                      100 >
                      80
                    ? "green"
                    : (codOrderData.courier_history.apis.Paperfly
                        .total_delivered_parcels /
                        codOrderData.courier_history.apis.Paperfly
                          .total_parcels) *
                        100 >
                      50
                    ? "yellow"
                    : "red"
                  : "red",
            },
            {
              courierName: "All Couriers",
              total: codOrderData.courier_history.total_parcels,
              success: codOrderData.courier_history.total_delivered,
              failed: codOrderData.courier_history.total_cancel,
              successRate:
                codOrderData.courier_history.total_parcels > 0
                  ? Math.round(
                      (codOrderData.courier_history.total_delivered /
                        codOrderData.courier_history.total_parcels) *
                        100
                    )
                  : 0,
              color: "blue",
            },
            {
              courierName: "HolyGift",
              total:
                codOrderData.customer?.total_orders ||
                (codOrderData.customer as any)?.total_orders ||
                0,
              success:
                codOrderData.customer?.completed_orders ||
                (codOrderData.customer as any)?.completed_orders ||
                0,
              failed:
                codOrderData.customer?.cancelled_orders ||
                (codOrderData.customer as any)?.cancelled_orders ||
                0,
              successRate:
                (codOrderData.customer?.total_orders ||
                  (codOrderData.customer as any)?.total_orders ||
                  0) > 0
                  ? Math.round(
                      ((codOrderData.customer?.completed_orders ||
                        (codOrderData.customer as any)?.completed_orders ||
                        0) /
                        (codOrderData.customer?.total_orders ||
                          (codOrderData.customer as any)?.total_orders ||
                          1)) *
                        100
                    )
                  : 0,
              color: "gray",
            },
          ]
        : [],
      notes: codOrderData.notes || {
        order_notes: [],
        staff_notes: [],
        packing_notes: [],
        customer_notes: [],
      },
      orderSource: codOrderData.order_source,
      orderTag: codOrderData.order_tag,
      customerTag: codOrderData.customer_tag,
      courier: codOrderData.courier,
      // COD change specific fields
      cod_change: codOrderData.cod_change,
      cod_changed_at: codOrderData.cod_changed_at,
      cod_change_approved: codOrderData.cod_change_approved,
      cod_change_approved_at: codOrderData.cod_change_approved_at,
      cod_change_approved_by: codOrderData.cod_change_approved_by,
    };

    return (
      <div>
        <Breadcrumbs items={breadcrumbsItems} />
        <CODChangeDetailsPage
          orderId={id}
          dropdownData={dropdownData}
          orderData={transformedOrderData as any}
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
              Please log in to view COD change order details.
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
            Error Loading COD Change Order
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

export default CODChangeOrderDetailsPageRoute;
