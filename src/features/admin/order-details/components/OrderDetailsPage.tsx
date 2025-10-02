"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrderUpdateService } from "../services/orderUpdateService";
import { toast } from "sonner";
import { ShippingInformationCard } from "./ShippingInformationCard";
import { CourierSuccessRateSection } from "./CourierSuccessRateSection";
import { OrderProductsTable } from "./OrderProductsTable";
import { OrderSummarySidebar } from "./OrderSummarySidebar";
import { OrderNotesSection } from "./OrderNotesSection";
import { OrderPaymentsSection } from "./OrderPaymentsSection";
import { EmployeeActivitySectionContainer } from "./EmployeeActivitySectionContainer";
import { updateOrderStatusWithRevalidation } from "../actions/orderActions";
import {
  addCustomerNote,
  addOrderNote,
  addPackingNote,
  addStaffNote,
} from "../actions/noteAction";
import { IOrderDetailsProps } from "../types/order-details";
import { CustomerFeedbackSection } from "./CustomerFeedbackSection";
import { PackingNotesSection } from "./PackingNotesSection";
import { StaffNotesSection } from "./StaffNotesSection";
import { getStatusColor } from "../utils/orderDetailsUtil";
import { ShippingInformationCardRef } from "../types/shippingInformationType";

export function OrderDetailsPage({
  orderId,
  dropdownData,
  orderData,
  paymentHistory,
  employeeActivity,
}: IOrderDetailsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const shippingInfoRef = useRef<ShippingInformationCardRef>(null);

  // Helper function for note operations using fake responses
  const handleNoteOperation = async (noteOrId: string, noteType: string) => {
    if (isUpdating || isPending) return;

    setIsUpdating(true);
    setUpdateError(null);
    let result;
    try {
      // Simulate API delay
      if (noteType === "orderNotes") {
        result = await addOrderNote(orderId, noteOrId);
      }
      if (noteType === "staffNotes") {
        result = await addStaffNote(orderId, noteOrId);
      }
      if (noteType === "packingNotes") {
        result = await addPackingNote(orderId, noteOrId);
      }
      if (noteType === "customerNotes") {
        result = await addCustomerNote(orderId, noteOrId);
      }
      if (result && result.success) {
        toast.success(result.message || `Add note successful`);
      } else if (result) {
        setUpdateError(result.error || `Failed to add note`);
        toast.error(result.error || `Failed to add note`);
      }
    } catch (error) {
      console.error(`Note add failed:`, error);
      const errorMessage =
        error instanceof Error ? error.message : `Failed to add note`;
      setUpdateError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
      router.refresh();
    }
  };

  // Handle status updates with business logic using fake responses
  const handleStatusUpdate = async (newStatus: string) => {
    if (!orderData || isUpdating || isPending) return;

    // Validate status transition
    if (
      !OrderUpdateService.isStatusTransitionAllowed(orderData.status, newStatus)
    ) {
      const allowedStatuses = OrderUpdateService.getAllowedStatusTransitions(
        orderData.status
      );
      const errorMessage =
        `Invalid status transition from '${orderData.status}' to '${newStatus}'. ` +
        `Allowed transitions: ${allowedStatuses.join(", ")}`;
      setUpdateError(errorMessage);
      toast.error(errorMessage);
      return;
    }

    setIsUpdating(true);
    setUpdateError(null);

    try {
      // Generate fake response
      const result = await updateOrderStatusWithRevalidation(
        orderId,
        newStatus
      );

      if (result.success) {
        toast.success(result.message || "Status updated successfully");
        router.refresh();
        // Use startTransition to simulate refresh
        startTransition(() => {
          console.log("Simulating page refresh after status update");
        });
      } else {
        setUpdateError(result.error || "Failed to update status");
        toast.error(result.error || "Failed to update status");
      }
    } catch (error) {
      console.error("Status update failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update status";
      setUpdateError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Update Status button click
  const handleUpdateStatusClick = async () => {
    if (!orderData || isUpdating || !shippingInfoRef.current) return;

    try {
      // Get pending changes from shipping information card
      const pendingChanges = shippingInfoRef.current.getPendingChanges();

      // Raw structure update placeholder – currently no direct update call since normalization removed
      console.log("Pending changes (raw):", pendingChanges);
    } catch (error) {
      console.error("Error updating order:", error);
      setUpdateError("Failed to update order information");
    }
  };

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
  console.log("Order Data:", orderData);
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
                {isUpdating && (
                  <span className="ml-2 text-blue-600 text-sm">
                    (Updating...)
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {/* Order type not present in normalized data; placeholder removed */}
              <Badge className={getStatusColor(orderData.status)}>
                {orderData.status.toUpperCase()}
              </Badge>
              <Button variant="outline">Print Invoice</Button>
              <Button
                disabled={isUpdating || isPending}
                onClick={handleUpdateStatusClick}
              >
                {isUpdating || isPending ? "Updating..." : "Update Status"}
              </Button>
            </div>
          </div>

          {/* Update Error Display */}
          {updateError && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="text-red-600 text-sm font-medium">
                    Update Error: {updateError}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setUpdateError(null)}
                  className="text-red-600 hover:text-red-800"
                >
                  ×
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Information */}
            <ShippingInformationCard
              ref={shippingInfoRef}
              customer={{
                name: orderData.shippingAddress?.name || "",
                phone: orderData.shippingAddress?.mobile || "",
                alternativePhone:
                  orderData.shippingAddress?.alternativeNumber || undefined,
                email: orderData.shippingAddress?.email || undefined,
              }}
              shippingAddress={{
                address: orderData.shippingAddress?.address || "",
                district: orderData.shippingAddress?.district || "",
              }}
              tags={{
                orderTag:
                  orderData.orderTag?._id ||
                  orderData.shippingAddress?.orderTag ||
                  "",
                customerTag:
                  orderData.customerTag?._id ||
                  orderData.shippingAddress?.customerTag ||
                  "",
              }}
              orderSource={
                orderData.orderSource?._id ||
                orderData.shippingAddress?.orderSource ||
                ""
              }
              totalOrders={orderData.shippingAddress?.totalOrders}
              completedDelivered={orderData.shippingAddress?.completedDelivered}
              dropdownData={dropdownData}
            />

            {/* Courier Success Rate */}
            {orderData.courierSuccessRates && (
              <CourierSuccessRateSection
                courierSuccessRates={Object.entries(
                  orderData.courierSuccessRates
                )
                  .filter(([k]) =>
                    ["pathao", "steadfast", "redx", "paperfly"].includes(k)
                  )
                  .map(([k, v]: any) => ({
                    courierName: k.charAt(0).toUpperCase() + k.slice(1),
                    total: v.total,
                    success: v.success,
                    failed: v.failed,
                    successRate: v.percentage,
                    color:
                      v.percentage > 80
                        ? "green"
                        : v.percentage > 50
                        ? "yellow"
                        : "red",
                  }))}
              />
            )}

            {/* Order Products */}
            <OrderProductsTable
              products={orderData.products.map((p: any) => ({
                id: p.id,
                name: p.name,
                image: p.image,
                variant: p.variant,
                unitPrice: p.unitPrice,
                quantity: p.quantity,
                discount: p.discount,
                discountPercentage:
                  p.unitPrice * p.quantity > 0
                    ? (p.discount / (p.unitPrice * p.quantity)) * 100
                    : 0,
                subtotal: p.subTotal,
              }))}
              onProductUpdate={() => console.log("Handle Product Table update")}
            />

            {/* Packing Notes */}
            <PackingNotesSection
              orderId={orderId}
              notes={orderData.notes?.packingNotes || []}
              onAddNote={async (note) => {
                await handleNoteOperation(note, "packingNotes");
              }}
            />

            {/* Staff Notes */}
            <StaffNotesSection
              orderId={orderId}
              notes={orderData.notes?.staffNotes || []}
              onAddNote={async (note) => {
                await handleNoteOperation(note, "staffNotes");
              }}
            />

            {/* Customer Feedback */}
            <CustomerFeedbackSection
              orderId={orderId}
              feedback={orderData.notes?.customerNotes || []}
              onAddFeedback={async (comment: string) => {
                await handleNoteOperation(comment, "customerNotes");
              }}
            />
            {/* Employee Activity */}
            <EmployeeActivitySectionContainer
              employeeActivity={employeeActivity.data || []}
            />

            {/* Order Status Tracking */}
            {/* <OrderStatusTracking
              statusTracking={orderData.statusTracking || []}
            /> */}
          </div>

          {/* Sidebar - Right Column */}
          <div className="lg:col-span-1 space-y-6">
            <OrderSummarySidebar
              orderData={{
                id: orderData.id,
                invoiceId: orderData.invoiceId,
                status: orderData.status as any,
                courier_status: orderData.courier_status || null,
                steadfast_consignment_id:
                  orderData.steadfast_consignment_id || null,
                courier_submitted_at: orderData.courier_submitted_at || null,
                steadfast_tracking_code:
                  orderData.steadfast_tracking_code || null,

                source:
                  orderData.orderSource?.name || orderData.orderSource || "",
                sourceWebsite: "",
                createdAt: orderData.createdAt,
                updatedAt: orderData.updatedAt,
                customer: {
                  name: orderData.shippingAddress?.name || "",
                  phone: orderData.shippingAddress?.mobile || "",
                  alternativePhone:
                    orderData.shippingAddress?.alternativeNumber || undefined,
                  email: orderData.shippingAddress?.email || undefined,
                },
                shippingAddress: {
                  address: orderData.shippingAddress?.address || "",
                  district: orderData.shippingAddress?.district || "",
                },
                products: orderData.products.map((p: any) => ({
                  id: p.id,
                  name: p.name,
                  image: p.image,
                  variant: p.variant,
                  unitPrice: p.unitPrice,
                  quantity: p.quantity,
                  discount: p.discount,
                  discountPercentage:
                    p.unitPrice * p.quantity > 0
                      ? (p.discount / (p.unitPrice * p.quantity)) * 100
                      : 0,
                  subtotal: p.subTotal,
                })),
                pricing: {
                  subtotal: orderData.orderSummary?.subTotal || 0,
                  discount: orderData.orderSummary?.discountAmount || 0,
                  shippingCharge: orderData.orderSummary?.shippingCharge || 0,
                  grandTotal: orderData.orderSummary?.grandTotal || 0,
                  paidAmount: orderData.orderSummary?.paidAmount || 0,
                  dueAmount: orderData.orderSummary?.dueAmount || 0,
                },
                courier: orderData.courier,
                courierSuccessRates: [],
                tags: {
                  orderTag:
                    orderData.orderTag?.name || orderData.orderTag || "",
                  customerTag:
                    orderData.customerTag?.name || orderData.customerTag || "",
                },
                orderNotes: orderData.notes?.orderNotes || [],
                packingNotes: [],
                staffNotes: [],
                customerFeedback: [],
                // payments: (orderData.payments || []).map((p: any) => ({
                //   id: p.id || p._id || "",
                //   date: p.createdAt || new Date().toISOString(),
                //   amount: p.amount || 0,
                //   addedBy: { id: "", name: p.addedBy || "System" },
                //   paymentMethod: p.paymentMethod || p.method,
                // })),
                employeeActivity: [],
                statusTracking: orderData.statusTracking || [],
              }}
              onStatusUpdate={handleStatusUpdate}
              onPricingUpdate={() => console.log("Handle Pricing Update")}
            />
            {/* Order Notes */}
            <OrderNotesSection
              orderId={orderId}
              notes={orderData.notes?.orderNotes || []}
              onAddNote={async (note) => {
                await handleNoteOperation(note, "orderNotes");
              }}
            />
            {/* Order Payments */}
            <OrderPaymentsSection
              payments={paymentHistory.data || []}
              orderId={orderId}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
