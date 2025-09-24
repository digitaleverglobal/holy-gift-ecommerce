"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { OrderDetailsProps } from "../types/order-details";
import type { IOrderDetailsResponse } from "../types/api-types";
import { ShippingInformationCard } from "./ShippingInformationCard";
import { CourierSuccessRateSection } from "./CourierSuccessRateSection";
import { OrderProductsTable } from "./OrderProductsTable";
import { OrderSummarySidebar } from "./OrderSummarySidebar";
import { OrderNotesSection } from "./OrderNotesSection";
import { CustomerFeedbackSection } from "./CustomerFeedbackSection";
import { OrderPaymentsSection } from "./OrderPaymentsSection";
import { EmployeeActivitySection } from "./EmployeeActivitySection";
import { OrderStatusTracking } from "./OrderStatusTracking";

export function OrderDetailsPage({ orderId, dropdownData }: OrderDetailsProps) {
  const [orderData, setOrderData] = useState<IOrderDetailsResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Handle product updates
  const handleProductUpdate = (productId: string, updates: any) => {
    if (!orderData) return;

    setOrderData((prevData) => {
      if (!prevData) return null;

      const updatedProducts = prevData.products.map((product) => {
        if (product.id === productId) {
          const updatedProduct = { ...product, ...updates };

          // If subtotal is being updated, also update subTotal to match the API property
          if (updates.subtotal !== undefined) {
            updatedProduct.subTotal = updates.subtotal;
          }

          // Ensure discountPercentage is properly calculated if discount or pricing changes
          if (
            updates.discount !== undefined ||
            updates.unitPrice !== undefined ||
            updates.quantity !== undefined
          ) {
            const finalUnitPrice =
              updates.unitPrice !== undefined
                ? updates.unitPrice
                : updatedProduct.unitPrice;
            const finalQuantity =
              updates.quantity !== undefined
                ? updates.quantity
                : updatedProduct.quantity;
            const finalDiscount =
              updates.discount !== undefined
                ? updates.discount
                : updatedProduct.discount;
            const subtotalBeforeDiscount = finalUnitPrice * finalQuantity;

            if (subtotalBeforeDiscount > 0) {
              updatedProduct.discountPercentage =
                (finalDiscount / subtotalBeforeDiscount) * 100;
            } else {
              updatedProduct.discountPercentage = 0;
            }
          }

          return updatedProduct;
        }
        return product;
      });

      // Recalculate order summary totals
      const newSubTotal = updatedProducts.reduce(
        (sum, product) => sum + product.subTotal,
        0
      );
      const newGrandTotal =
        newSubTotal +
        prevData.orderSummary.shippingCharge -
        prevData.orderSummary.discountAmount;
      const newDueAmount = newGrandTotal - prevData.orderSummary.paidAmount;

      return {
        ...prevData,
        products: updatedProducts,
        orderSummary: {
          ...prevData.orderSummary,
          subTotal: newSubTotal,
          grandTotal: newGrandTotal,
          dueAmount: newDueAmount,
        },
      };
    });
  };

  useEffect(() => {
    const fetchOrderData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`/api/admin/orders/${orderId}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch order details");
        }

        if (result.status && result.data) {
          setOrderData(result.data);
        } else {
          throw new Error("Invalid response format");
        }
      } catch (error) {
        console.error("Error fetching order data:", error);
        setError(error instanceof Error ? error.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    };

    if (orderId) {
      fetchOrderData();
    }
  }, [orderId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600">Error</h2>
          <p className="mt-2 text-gray-600">{error}</p>
          <Button
            onClick={() => window.location.reload()}
            className="mt-4"
            variant="outline"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Order Not Found</h2>
          <p className="mt-2 text-gray-600">
            The order you're looking for doesn't exist.
          </p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "confirmed":
        return "bg-blue-100 text-blue-800";
      case "processing":
        return "bg-purple-100 text-purple-800";
      case "in_courier":
        return "bg-orange-100 text-orange-800";
      case "delivered":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "returned":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Order Details - {orderData.invoiceId}
              </h1>
              <p className="text-gray-600 mt-1">
                Created on {new Date(orderData.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Badge
                // className={getStatusColor(orderData.orderType)}
                variant={"secondary"}
              >
                {orderData.orderType
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())}
              </Badge>
              <Badge className={getStatusColor(orderData.status)}>
                {orderData.status.toUpperCase()}
              </Badge>
              <Button variant="outline">Print Invoice</Button>
              <Button>Update Status</Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Information */}
            <ShippingInformationCard
              customer={{
                name: orderData.shippingAddress.name,
                phone: orderData.shippingAddress.mobile,
                alternativePhone: orderData.shippingAddress.alternativeNumber,
                email: orderData.shippingAddress.email,
              }}
              shippingAddress={{
                address: orderData.shippingAddress.address,
                district: orderData.shippingAddress.district,
              }}
              tags={{
                orderTag: orderData.shippingAddress.orderTag,
                customerTag: orderData.shippingAddress.customerTag,
              }}
              orderSource={orderData.shippingAddress.orderSource}
              totalOrders={orderData.shippingAddress.totalOrders}
              completedDelivered={orderData.shippingAddress.completedDelivered}
              dropdownData={dropdownData}
              onUpdate={(updates) => {
                // Handle updates to shipping information
                console.log("Shipping info updates:", updates);
                // You can implement API call to update the order here
              }}
            />

            {/* Courier Success Rate */}
            <CourierSuccessRateSection
              courierSuccessRates={[
                {
                  courierName: "Pathao",
                  total: orderData.courierSuccessRates.pathao.total,
                  success: orderData.courierSuccessRates.pathao.success,
                  failed: orderData.courierSuccessRates.pathao.failed,
                  successRate: orderData.courierSuccessRates.pathao.percentage,
                  color:
                    orderData.courierSuccessRates.pathao.percentage > 80
                      ? "green"
                      : orderData.courierSuccessRates.pathao.percentage > 50
                      ? "yellow"
                      : "red",
                },
                {
                  courierName: "Steadfast",
                  total: orderData.courierSuccessRates.steadfast.total,
                  success: orderData.courierSuccessRates.steadfast.success,
                  failed: orderData.courierSuccessRates.steadfast.failed,
                  successRate:
                    orderData.courierSuccessRates.steadfast.percentage,
                  color:
                    orderData.courierSuccessRates.steadfast.percentage > 80
                      ? "green"
                      : orderData.courierSuccessRates.steadfast.percentage > 50
                      ? "yellow"
                      : "red",
                },
                {
                  courierName: "RedX",
                  total: orderData.courierSuccessRates.redx.total,
                  success: orderData.courierSuccessRates.redx.success,
                  failed: orderData.courierSuccessRates.redx.failed,
                  successRate: orderData.courierSuccessRates.redx.percentage,
                  color:
                    orderData.courierSuccessRates.redx.percentage > 80
                      ? "green"
                      : orderData.courierSuccessRates.redx.percentage > 50
                      ? "yellow"
                      : "red",
                },
                {
                  courierName: "Paperfly",
                  total: orderData.courierSuccessRates.paperfly.total,
                  success: orderData.courierSuccessRates.paperfly.success,
                  failed: orderData.courierSuccessRates.paperfly.failed,
                  successRate:
                    orderData.courierSuccessRates.paperfly.percentage,
                  color:
                    orderData.courierSuccessRates.paperfly.percentage > 80
                      ? "green"
                      : orderData.courierSuccessRates.paperfly.percentage > 50
                      ? "yellow"
                      : "red",
                },
                {
                  courierName: "All",
                  total: orderData.courierSuccessRates.total.total,
                  success: orderData.courierSuccessRates.total.success,
                  failed: orderData.courierSuccessRates.total.failed,
                  successRate: orderData.courierSuccessRates.total.percentage,
                  color: "blue",
                },
              ]}
            />

            {/* Order Products */}
            <OrderProductsTable
              products={orderData.products.map((product) => ({
                ...product,
                unitPrice: product.unitPrice,
                discountPercentage:
                  product.unitPrice * product.quantity > 0
                    ? (product.discount /
                        (product.unitPrice * product.quantity)) *
                      100
                    : 0,
                subtotal: product.subTotal,
              }))}
              onProductUpdate={handleProductUpdate}
            />

            {/* Order Notes */}
            <OrderNotesSection
              notes={orderData.staffNotes}
              onAddNote={(note) => {
                // Handle adding note
                console.log("Add note:", note);
              }}
            />

            {/* Customer Feedback */}
            <CustomerFeedbackSection
              feedback={orderData.customerNotes.map((note) => ({
                id: note.id,
                rating: 5,
                comment: note.note,
                addedBy: note.addedBy,
                createdAt: note.createdAt,
              }))}
              onAddFeedback={(feedback) => {
                // Handle adding feedback
                console.log("Add feedback:", feedback);
              }}
            />

            {/* Order Payments */}
            <OrderPaymentsSection
              payments={orderData.payments}
              onAddPayment={(payment) => {
                // Handle adding payment
                console.log("Add payment:", payment);
              }}
            />

            {/* Employee Activity */}
            <EmployeeActivitySection activities={[]} />

            {/* Order Status Tracking */}
            <OrderStatusTracking statusTracking={orderData.statusTracking} />
          </div>

          {/* Sidebar - Right Column */}
          <div className="lg:col-span-1">
            <OrderSummarySidebar
              orderData={{
                id: orderData.id,
                invoiceId: orderData.invoiceId,
                status: orderData.status as any,
                source: orderData.shippingAddress.orderSource,
                sourceWebsite: "",
                createdAt: orderData.createdAt,
                updatedAt: orderData.updatedAt,
                customer: {
                  name: orderData.shippingAddress.name,
                  phone: orderData.shippingAddress.mobile,
                  alternativePhone: orderData.shippingAddress.alternativeNumber,
                  email: orderData.shippingAddress.email,
                },
                shippingAddress: {
                  address: orderData.shippingAddress.address,
                  district: orderData.shippingAddress.district,
                },
                products: orderData.products.map((product) => ({
                  id: product.id,
                  name: product.name,
                  image: product.image,
                  variant: product.variant,
                  unitPrice: product.unitPrice,
                  quantity: product.quantity,
                  discount: product.discount,
                  discountPercentage:
                    product.unitPrice * product.quantity > 0
                      ? (product.discount /
                          (product.unitPrice * product.quantity)) *
                        100
                      : 0,
                  subtotal: product.subTotal,
                })),
                pricing: {
                  subtotal: orderData.orderSummary.subTotal,
                  discount: orderData.orderSummary.discountAmount,
                  shippingCharge: orderData.orderSummary.shippingCharge,
                  grandTotal: orderData.orderSummary.grandTotal,
                  paidAmount: orderData.orderSummary.paidAmount,
                  dueAmount: orderData.orderSummary.dueAmount,
                },
                courier: {
                  name: "N/A",
                  chargedToCustomer: false,
                },
                courierSuccessRates: [],
                tags: {
                  orderTag: orderData.shippingAddress.orderTag,
                  customerTag: orderData.shippingAddress.customerTag,
                },
                notes: orderData.staffNotes,
                customerFeedback: [],
                payments: orderData.payments,
                employeeActivity: [],
                statusTracking: orderData.statusTracking,
              }}
              onStatusUpdate={(status, note) => {
                // Handle status update
                console.log("Update status:", status, note);
              }}
              onPaymentAdd={(payment) => {
                // Handle payment addition
                console.log("Add payment:", payment);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
