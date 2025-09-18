"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { OrderDetails } from "../../types/order_details";
import { mockOrderDetails } from "../../data/order-details";
import { ShippingAddressSection } from "./shipping-address-section";
import { CourierSuccessSection } from "./courier-success-section";
import { OrderProductsSection } from "./order-products-section";
import { OrderSummarySection } from "./order-summary-section";
import { NotesSections } from "./notes-section";
import { PaymentsTrackingSections } from "./payment-tracking-section";

export default function OrderDetailsPage() {
  const params = useParams();
  const orderId = params.id as string;
  console.log("orderId:", orderId);

  // In a real app, you would fetch the order details based on the ID
  const [orderDetails, setOrderDetails] =
    useState<OrderDetails>(mockOrderDetails);

  const handleUpdate = (field: string, value: any) => {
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
        />

        {/* Courier Success Rate Section */}
        <CourierSuccessSection orderDetails={orderDetails} />

        {/* Order Products Section */}
        <OrderProductsSection
          orderDetails={orderDetails}
          onUpdate={handleUpdate}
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
