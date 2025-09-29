"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { OrderDetailsProps } from "../types/order-details";
import type { IOrderDetailsResponse } from "../types/api-types";
import {
  OrderUpdateService,
  OrderUpdateData,
} from "../services/orderUpdateService";
import {
  updateOrderWithRevalidation,
  updateOrderStatusWithRevalidation,
  addPaymentWithRevalidation,
  addNoteWithRevalidation,
} from "../actions/orderActions";
import { toast } from "sonner";
import {
  ShippingInformationCard,
  ShippingInformationCardRef,
} from "./ShippingInformationCard";
import { CourierSuccessRateSection } from "./CourierSuccessRateSection";
import { OrderProductsTable } from "./OrderProductsTable";
import { OrderSummarySidebar } from "./OrderSummarySidebar";
import { OrderNotesSection } from "./OrderNotesSection";
import { PackingNotesSection } from "./PackingNotesSection";
import { StaffNotesSection } from "./StaffNotesSection";
import { CustomerFeedbackSection } from "./CustomerFeedbackSection";
import { OrderPaymentsSection } from "./OrderPaymentsSection";
import { EmployeeActivitySectionContainer } from "./EmployeeActivitySectionContainer";
import { OrderStatusTracking } from "./OrderStatusTracking";

export function OrderDetailsPage({
  orderId,
  dropdownData,
  initialOrderData,
}: OrderDetailsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [orderData, setOrderData] = useState<IOrderDetailsResponse | null>(
    initialOrderData || null
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [activityRefreshTrigger, setActivityRefreshTrigger] = useState(0);

  // Ref for shipping information card
  const shippingInfoRef = useRef<ShippingInformationCardRef>(null);

  // Helper function to refresh order data and activity timeline
  const refreshAllData = async () => {
    await fetchOrderData();
    setActivityRefreshTrigger((prev) => prev + 1);
  };

  // Helper function for note operations using server actions
  const handleNoteOperation = async (
    operation: "add" | "update" | "delete",
    noteType: string,
    noteOrId: string,
    noteId?: string
  ) => {
    if (isUpdating || isPending) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      let result;

      if (operation === "add") {
        result = await addNoteWithRevalidation(orderId, noteType, noteOrId);
      } else {
        // For update and delete operations, use the existing OrderUpdateService
        // since we haven't created server actions for these yet
        if (operation === "update" && noteId) {
          await OrderUpdateService.updateNote(orderId, noteId, noteOrId, {
            onSuccess: () => {
              startTransition(() => {
                router.refresh();
              });
              setActivityRefreshTrigger((prev) => prev + 1);
            },
            onError: (error) => {
              const errorMessage =
                error instanceof Error
                  ? error.message
                  : "Failed to update note";
              setUpdateError(errorMessage);
              toast.error(errorMessage);
            },
          });
          return;
        } else if (operation === "delete") {
          await OrderUpdateService.deleteNote(orderId, noteOrId, {
            onSuccess: () => {
              startTransition(() => {
                router.refresh();
              });
              setActivityRefreshTrigger((prev) => prev + 1);
            },
            onError: (error) => {
              const errorMessage =
                error instanceof Error
                  ? error.message
                  : "Failed to delete note";
              setUpdateError(errorMessage);
              toast.error(errorMessage);
            },
          });
          return;
        }
      }

      if (result && result.success) {
        toast.success(result.message || `${operation} note successful`);

        // Use startTransition to trigger a refresh without full page reload
        startTransition(() => {
          router.refresh();
        });

        // Trigger activity refresh
        setActivityRefreshTrigger((prev) => prev + 1);
      } else if (result) {
        setUpdateError(result.error || `Failed to ${operation} note`);
        toast.error(result.error || `Failed to ${operation} note`);
      }
    } catch (error) {
      console.error(`Note ${operation} failed:`, error);
      const errorMessage =
        error instanceof Error ? error.message : `Failed to ${operation} note`;
      setUpdateError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Fetch order data from API (for updates only)
  const fetchOrderData = async () => {
    try {
      const response = await fetch(`/api/orders/${orderId}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch order details");
      }

      if (result.success && result.data) {
        setOrderData(result.data);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error("Error fetching order data:", error);
      // Don't show error for refresh operations, just log it
    }
  };

  // Comprehensive order update handler using server actions
  const handleOrderUpdate = async (
    updateData: OrderUpdateData,
    reason?: string
  ) => {
    if (!orderData || isUpdating || isPending) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      // Use server action for updates with revalidation
      const result = await updateOrderWithRevalidation(
        orderId,
        updateData,
        reason
      );

      if (result.success) {
        toast.success(result.message || "Order updated successfully");

        // Use startTransition to trigger a refresh without full page reload
        startTransition(() => {
          router.refresh();
        });

        // Trigger activity refresh
        setActivityRefreshTrigger((prev) => prev + 1);
      } else {
        setUpdateError(result.error || "Failed to update order");
        toast.error(result.error || "Failed to update order");
      }

      return result;
    } catch (error) {
      console.error("Update failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Update failed";
      setUpdateError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle product updates with API persistence
  const handleProductUpdate = async (productId: string, updates: any) => {
    if (!orderData || isUpdating) return;

    // Optimistically update UI first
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

    // Then persist to API
    if (orderData && orderData.products) {
      const items = orderData.products.map((product) => {
        if (product.id === productId) {
          return {
            _id: product.id,
            product_variant_id: product.variant || "", // You might need to store variant ID differently
            quantity:
              updates.quantity !== undefined
                ? updates.quantity
                : product.quantity,
            unit_price:
              updates.unitPrice !== undefined
                ? updates.unitPrice
                : product.unitPrice,
            discount_type: "amount" as const,
            discount_amount:
              updates.discount !== undefined
                ? updates.discount
                : product.discount,
          };
        }
        return {
          _id: product.id,
          product_variant_id: product.variant || "",
          quantity: product.quantity,
          unit_price: product.unitPrice,
          discount_type: "amount" as const,
          discount_amount: product.discount,
        };
      });

      await handleOrderUpdate({ items }, `Updated product ${productId}`);
    }
  };

  // Handle status updates with business logic using server actions
  const handleStatusUpdate = async (newStatus: string, note?: string) => {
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
      const result = await updateOrderStatusWithRevalidation(
        orderId,
        newStatus,
        note || `Status updated to ${newStatus}`
      );

      if (result.success) {
        toast.success(result.message || "Status updated successfully");

        // Use startTransition to trigger a refresh without full page reload
        startTransition(() => {
          router.refresh();
        });

        // Trigger activity refresh
        setActivityRefreshTrigger((prev) => prev + 1);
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

  // Handle payment addition using server actions
  const handlePaymentAdd = async (payment: {
    amount: number;
    method: string;
    note?: string;
  }) => {
    if (!orderData || isUpdating || isPending) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      const result = await addPaymentWithRevalidation(orderId, payment);

      if (result.success) {
        toast.success(result.message || "Payment added successfully");

        // Use startTransition to trigger a refresh without full page reload
        startTransition(() => {
          router.refresh();
        });

        // Trigger activity refresh
        setActivityRefreshTrigger((prev) => prev + 1);
      } else {
        setUpdateError(result.error || "Failed to add payment");
        toast.error(result.error || "Failed to add payment");
      }
    } catch (error) {
      console.error("Payment add failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to add payment";
      setUpdateError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle pricing updates
  const handlePricingUpdate = async (pricingUpdates: {
    discount?: number;
    shippingCharge?: number;
    courierCharge?: number;
  }) => {
    if (!orderData || isUpdating) return;

    await OrderUpdateService.updateOrderPricing(
      orderId,
      {
        discount_amount: pricingUpdates.discount,
        shipping_charge: pricingUpdates.shippingCharge,
        courier_charge_to_me: pricingUpdates.courierCharge,
        discount_type: "amount",
      },
      "Pricing updated from order details",
      {
        onSuccess: () => {
          fetchOrderData();
        },
        onError: (error) => {
          setUpdateError(
            error instanceof Error
              ? error.message
              : typeof error === "object" && error.message
              ? error.message
              : "Failed to update pricing"
          );
        },
      }
    );
  };

  // Handle shipping information updates
  const handleShippingUpdate = async (updates: {
    customer?: any;
    shippingAddress?: any;
    tags?: any;
    orderSource?: string;
  }) => {
    if (!orderData || isUpdating) return;

    const updateData: OrderUpdateData = {};

    if (updates.shippingAddress) {
      updateData.shipping_address = updates.shippingAddress.address;
      updateData.district = updates.shippingAddress.district;
    }

    if (updates.tags) {
      updateData.order_tag = updates.tags.orderTag;
      updateData.customer_tag = updates.tags.customerTag;
    }

    if (updates.orderSource) {
      updateData.order_source = updates.orderSource;
    }

    if (Object.keys(updateData).length > 0) {
      await handleOrderUpdate(updateData, "Shipping information updated");
    }
  };

  // Handle Update Status button click
  const handleUpdateStatusClick = async () => {
    if (!orderData || isUpdating || !shippingInfoRef.current) return;

    try {
      // Get pending changes from shipping information card
      const pendingChanges = shippingInfoRef.current.getPendingChanges();

      const updateData: OrderUpdateData = {};
      let hasChanges = false;

      // Check if there are changes to apply
      if (
        pendingChanges.tags.orderTag !==
        (orderData.orderTag?._id || orderData.orderTag || "")
      ) {
        updateData.order_tag = pendingChanges.tags.orderTag;
        hasChanges = true;
      }

      if (
        pendingChanges.tags.customerTag !==
        (orderData.customerTag?._id || orderData.customerTag || "")
      ) {
        updateData.customer_tag = pendingChanges.tags.customerTag;
        hasChanges = true;
      }

      if (
        pendingChanges.orderSource !==
        (orderData.orderSource?._id || orderData.orderSource || "")
      ) {
        updateData.order_source = pendingChanges.orderSource;
        hasChanges = true;
      }

      if (hasChanges) {
        await handleOrderUpdate(updateData, "Order information updated");
      } else {
        // You could show a toast or modal for status update without changes
        console.log("No changes to apply");
      }
    } catch (error) {
      console.error("Error updating order:", error);
      setUpdateError("Failed to update order information");
    }
  };

  // Initialize data from server-side props
  useEffect(() => {
    if (initialOrderData && !orderData) {
      setOrderData(initialOrderData);
    }
  }, [initialOrderData]);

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
              <Badge
                // className={getStatusColor(orderData.orderType)}
                variant={"secondary"}
              >
                {(orderData.orderType || "online")
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())}
              </Badge>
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

          {/* Loading Overlay */}
          {(isUpdating || isPending) && (
            <div className="fixed inset-0 bg-black bg-opacity-20 z-50 flex items-center justify-center">
              <div className="bg-white rounded-lg p-6 shadow-lg">
                <div className="flex items-center space-x-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="text-gray-700">
                    {isPending ? "Refreshing data..." : "Updating order..."}
                  </span>
                </div>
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
                orderTag:
                  orderData.orderTag?._id ||
                  orderData.orderTag ||
                  orderData.shippingAddress?.orderTag ||
                  "",
                customerTag:
                  orderData.customerTag?._id ||
                  orderData.customerTag ||
                  orderData.shippingAddress?.customerTag ||
                  "",
              }}
              orderSource={
                orderData.orderSource?._id ||
                orderData.orderSource ||
                orderData.shippingAddress?.orderSource ||
                ""
              }
              totalOrders={orderData.shippingAddress.totalOrders}
              completedDelivered={orderData.shippingAddress.completedDelivered}
              dropdownData={dropdownData}
              onUpdate={handleShippingUpdate}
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
              notes={orderData.notes?.orderNotes || []}
              onAddNote={async (note) => {
                await handleNoteOperation("add", "order_note", note);
              }}
            />

            {/* Packing Notes */}
            <PackingNotesSection
              notes={orderData.notes?.packingNotes || []}
              onAddNote={async (note) => {
                await handleNoteOperation("add", "packaging_note", note);
              }}
              onEditNote={async (noteId, note) => {
                await handleNoteOperation(
                  "update",
                  "packaging_note",
                  note,
                  noteId
                );
              }}
              onDeleteNote={async (noteId) => {
                await handleNoteOperation("delete", "packaging_note", noteId);
              }}
            />

            {/* Staff Notes */}
            <StaffNotesSection
              notes={orderData.notes?.staffNotes || []}
              onAddNote={async (note) => {
                await handleNoteOperation("add", "staff_note", note);
              }}
              onEditNote={async (noteId, note) => {
                await handleNoteOperation("update", "staff_note", note, noteId);
              }}
              onDeleteNote={async (noteId) => {
                await handleNoteOperation("delete", "staff_note", noteId);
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
              onAddFeedback={async (feedback) => {
                await handleNoteOperation(
                  "add",
                  "customer_note",
                  feedback.comment
                );
              }}
            />

            {/* Order Payments */}
            <OrderPaymentsSection
              payments={orderData.payments}
              onAddPayment={handlePaymentAdd}
            />

            {/* Employee Activity */}
            <EmployeeActivitySectionContainer
              orderId={orderId}
              refreshTrigger={activityRefreshTrigger}
            />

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
                source:
                  orderData.orderSource?.name || orderData.orderSource || "",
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
                  orderTag:
                    orderData.orderTag?.name || orderData.orderTag || "",
                  customerTag:
                    orderData.customerTag?.name || orderData.customerTag || "",
                },
                notes: orderData.staffNotes,
                packingNotes: [], // Add packingNotes property
                staffNotes: orderData.staffNotes, // Add staffNotes property
                customerFeedback: [],
                payments: orderData.payments,
                employeeActivity: [],
                statusTracking: orderData.statusTracking,
              }}
              onStatusUpdate={handleStatusUpdate}
              onPaymentAdd={handlePaymentAdd}
              onPricingUpdate={handlePricingUpdate}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
