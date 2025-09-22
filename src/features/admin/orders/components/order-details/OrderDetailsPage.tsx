"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import axios from "axios";
import { OrderDetails } from "../../types/order_details";
import { ShippingAddressSection } from "./shipping-address-section-new";
import { CourierSuccessSection } from "./courier-success-section";
import { OrderProductsSection } from "./order-products-section";
import { OrderSummarySection } from "./order-summary-section";
import { NotesSections } from "./notes-section";
import { PaymentsTrackingSections } from "./payment-tracking-section";
import {
  updateOrder,
  updateOrderItem,
  deleteOrderItem,
  updateOrderTags,
  updateOrderNotes,
  updateOrderPricing,
  updateShippingAddress,
} from "@/lib/order-api";
import { toast } from "sonner";

interface OrderDetailsPageProps {
  orderDetails: OrderDetails;
  additionalData?: {
    orderTags: any[];
    customerTags: any[];
    orderSources: any[];
  };
}

export default function OrderDetailsPage({
  orderDetails: initialOrderDetails,
  additionalData,
}: OrderDetailsPageProps) {
  const params = useParams();
  const orderId = params.id as string;
  console.log("orderId:", orderId);

  const [orderDetails, setOrderDetails] =
    useState<OrderDetails>(initialOrderDetails);
  const [isSendingToSteadfast, setIsSendingToSteadfast] = useState(false);
  const [steadfastStatus, setSteadfastStatus] = useState<{
    isSent: boolean;
    consignmentId?: number;
    trackingCode?: string;
    canSend: boolean;
  }>({
    isSent: false,
    canSend: orderDetails.status === "confirmed",
  });

  // Fetch Steadfast status on component mount
  useEffect(() => {
    const fetchSteadfastStatus = async () => {
      try {
        const response = await axios.get(
          `/api/admin/orders/${orderId}/steadfast`
        );
        if (response.data.status && response.data.data) {
          const data = response.data.data;
          setSteadfastStatus({
            isSent: data.is_sent_to_steadfast,
            consignmentId: data.consignment_id,
            trackingCode: data.tracking_code,
            canSend: data.can_send_to_steadfast,
          });
        }
      } catch (error) {
        console.error("Error fetching Steadfast status:", error);
        // Keep default state on error
      }
    };

    if (orderId) {
      fetchSteadfastStatus();
    }
  }, [orderId]);

  const handleUpdate = async (field: string, value: any) => {
    try {
      // Optimistically update the UI
      setOrderDetails((prev) => {
        if (field.includes(".")) {
          const [section, subField] = field.split(".");

          return {
            ...prev,
            [section]: {
              ...(prev[section as keyof OrderDetails] as Record<string, any>), // 👈 assert as object
              [subField]: value,
            },
          };
        }
        return {
          ...prev,
          [field]: value,
        };
      });

      // Make API call based on field type
      let apiCall;
      switch (field) {
        case "shippingAddress.address":
          apiCall = updateShippingAddress(orderId, value);
          break;
        case "shippingAddress.district":
          apiCall = updateShippingAddress(
            orderId,
            orderDetails.shippingAddress.address,
            value
          );
          break;
        case "shippingAddress.orderTag":
          apiCall = updateOrderTags(
            orderId,
            value,
            orderDetails.shippingAddress.customerTag
          );
          break;
        case "shippingAddress.customerTag":
          apiCall = updateOrderTags(
            orderId,
            orderDetails.shippingAddress.orderTag,
            value
          );
          break;
        case "orderSummary.orderNote":
          apiCall = updateOrderNotes(orderId, { order_note: value });
          break;
        case "orderSummary.deliveryNote":
          apiCall = updateOrderNotes(orderId, { staff_note: value });
          break;
        case "orderSummary.packingNote":
          apiCall = updateOrderNotes(orderId, { packaging_note: value });
          break;
        case "orderSummary.salesNote":
          apiCall = updateOrderNotes(orderId, { customer_note: value });
          break;
        case "orderSummary.shippingCharge":
          apiCall = updateOrderPricing(orderId, {
            shipping_charge: Number(value),
          });
          break;
        case "orderSummary.discountAmount":
          apiCall = updateOrderPricing(orderId, {
            discount_amount: Number(value),
          });
          break;
        case "orderSummary.courierChargedToMe":
          apiCall = updateOrderPricing(orderId, {
            courier_charge_to_me: Number(value),
          });
          break;
        case "orderSummary.couponApply":
          apiCall = updateOrderPricing(orderId, {
            coupon_amount: Number(value),
          });
          break;
        case "status":
          apiCall = updateOrder(orderId, { order_status: value });
          break;
        case "referenceNo":
          apiCall = updateOrder(orderId, { reference_no: value });
          break;
        default:
          console.warn(`Unhandled field update: ${field}`);
          return;
      }

      if (apiCall) {
        const response = await apiCall;
        if (response.data?.status) {
          toast.success("Order updated successfully");
        } else {
          throw new Error(response.data?.message || "Failed to update order");
        }
      }
    } catch (error: any) {
      console.error("Error updating order:", error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to update order"
      );

      // Revert optimistic update on error
      window.location.reload(); // Simple approach to revert state
    }
  };

  const handleProductUpdate = async (
    productId: string,
    field: string,
    value: any
  ) => {
    try {
      // Optimistically update the UI
      setOrderDetails((prev) => ({
        ...prev,
        products: prev.products.map((product) =>
          product.id === productId ? { ...product, [field]: value } : product
        ),
      }));

      let apiCall;
      switch (field) {
        case "quantity":
          apiCall = updateOrderItem(orderId, productId, {
            quantity: Number(value),
          });
          break;
        case "unitPrice":
          apiCall = updateOrderItem(orderId, productId, {
            unit_price: Number(value),
          });
          break;
        case "discount":
          apiCall = updateOrderItem(orderId, productId, {
            discount_amount: Number(value),
          });
          break;
        default:
          console.warn(`Unhandled product field update: ${field}`);
          return;
      }

      if (apiCall) {
        const response = await apiCall;
        if (response.data?.status) {
          toast.success("Product updated successfully");
          // Refresh page to get updated totals
          window.location.reload();
        } else {
          throw new Error(response.data?.message || "Failed to update product");
        }
      }
    } catch (error: any) {
      console.error("Error updating product:", error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to update product"
      );
      window.location.reload();
    }
  };

  const handleProductDelete = async (productId: string) => {
    try {
      // Optimistically update the UI
      setOrderDetails((prev) => ({
        ...prev,
        products: prev.products.filter((product) => product.id !== productId),
      }));

      const response = await deleteOrderItem(orderId, productId);
      if (response.data?.status) {
        toast.success("Product removed successfully");
        // Refresh page to get updated totals
        window.location.reload();
      } else {
        throw new Error(response.data?.message || "Failed to remove product");
      }
    } catch (error: any) {
      console.error("Error deleting product:", error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to remove product"
      );
      window.location.reload();
    }
  };

  const handleSendToSteadfast = async () => {
    if (!steadfastStatus.canSend) {
      toast.error("Order must be confirmed to send to Steadfast");
      return;
    }

    if (steadfastStatus.isSent) {
      toast.error("Order has already been sent to Steadfast");
      return;
    }

    try {
      setIsSendingToSteadfast(true);

      const response = await axios.post(
        `/api/admin/orders/${orderId}/steadfast`
      );

      if (response.data.status) {
        toast.success("Order successfully sent to Steadfast!");

        // Update steadfast status
        setSteadfastStatus({
          isSent: true,
          consignmentId: response.data.data.consignment_id,
          trackingCode: response.data.data.tracking_code,
          canSend: false,
        });

        // Optionally refresh the page to show updated data
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        throw new Error(
          response.data.message || "Failed to send order to Steadfast"
        );
      }
    } catch (error: any) {
      console.error("Error sending to Steadfast:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to send order to Steadfast";

      toast.error(errorMessage);

      // Show detailed error if available
      if (error.response?.data?.data?.steadfast_response?.errors) {
        const errors = error.response.data.data.steadfast_response.errors;
        const errorDetails = Object.entries(errors)
          .map(
            ([field, messages]: [string, any]) =>
              `${field}: ${
                Array.isArray(messages) ? messages.join(", ") : messages
              }`
          )
          .join("; ");
        toast.error(`Details: ${errorDetails}`);
      }
    } finally {
      setIsSendingToSteadfast(false);
    }
  };

  return (
    <div className="min-h-screen ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin/order-management/orders/all-orders">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Orders
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Order Details
              </h1>
              <p className="text-gray-600 mt-1">
                Order #{orderDetails.invoiceId} -{" "}
                {orderDetails.shippingAddress.name}
              </p>
            </div>
          </div>
        </div>

        {/* Shipping Address Section */}
        <ShippingAddressSection
          orderDetails={orderDetails}
          onUpdate={handleUpdate}
          additionalData={additionalData}
        />

        {/* Courier Success Rate Section */}
        <CourierSuccessSection orderDetails={orderDetails} />

        {/* Order Products Section */}
        <OrderProductsSection
          orderDetails={orderDetails}
          onUpdate={handleUpdate}
          onProductUpdate={handleProductUpdate}
          onProductDelete={handleProductDelete}
          onSendToSteadfast={handleSendToSteadfast}
          isSendingToSteadfast={isSendingToSteadfast}
          steadfastStatus={steadfastStatus}
        />

        {/* Order Summary Section */}
        <OrderSummarySection
          orderDetails={orderDetails}
          onUpdate={handleUpdate}
        />

        {/* Notes Sections */}
        <NotesSections orderDetails={orderDetails} onUpdate={handleUpdate} />

        {/* Payments and Tracking Sections */}
        <PaymentsTrackingSections
          orderDetails={orderDetails}
          onUpdate={handleUpdate}
        />
      </div>
    </div>
  );
}
