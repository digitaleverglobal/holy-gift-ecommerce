"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Printer, Save, Copy, Check, CheckCircle2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { OrderUpdateService } from "@/features/admin/order-details/services/orderUpdateService";
import { toast } from "sonner";
import {
  CODShippingInformationCard,
  CODShippingInformationCardRef,
} from "./CODShippingInformationCard";
import { updateOrderStatusWithRevalidation } from "@/features/admin/order-details/actions/orderActions";
import {
  addCustomerNote,
  addOrderNote,
  addPackingNote,
  addStaffNote,
} from "@/features/admin/order-details/actions/noteAction";
import { updateOrder } from "@/features/admin/order-details/server/updateOrder";
import type {
  IOrderDetailsProps,
  IOrderProduct,
  IOrderProductUpdate,
} from "@/features/admin/order-details/types/order-details";
import { getStatusColor } from "@/features/admin/order-details/utils/orderDetailsUtil";
import { printInvoice } from "@/features/admin/invoice/lib/printInvoice";
import { IPrintInvoiceData } from "@/features/admin/invoice/lib/invoiceUtils";
import { getProductImage } from "@/features/admin/order-details/types/product-variant";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { copyToClipboard } from "@/utils/copyUtils";
import { CODCourierSuccessRateSection } from "./CODCourierSuccessRateSection";
import { CODOrderProductsTable } from "./CODOrderProductsTable";
import { CODOrderNotesSection } from "./CODOrderNotesSection";
import { CODPackingNotesSection } from "./CODPackingNotesSection";
import { CODStaffNotesSection } from "./CODStaffNotesSection";
import { CODOrderSummarySidebar } from "./CODOrderSummarySidebar";
import { CODOrderPaymentsSection } from "./CODOrderPaymentsSection";
import { CODEmployeeActivitySectionContainer } from "./CODEmployeeActivitySectionContainer";
import { getLastPackagingNoteForInvoice } from "../../invoice/server/getLastPackagingNoteForInvoice";

export function CODChangeDetailsPage({
  orderId,
  dropdownData,
  orderData,
  paymentHistory,
  employeeActivity,
  invoiceSettings,
  cancelReasons,
}: IOrderDetailsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());
  const [isApprovingCOD, setIsApprovingCOD] = useState(false);
  const [codApproved, setCodApproved] = useState(
    (orderData as any)?.cod_change_approved || false
  );
  const [showCODApprovalModal, setShowCODApprovalModal] = useState(false);

  // State for tracking product updates
  const [productUpdates, setProductUpdates] = useState<
    Record<string, IOrderProductUpdate>
  >({});

  // State to trigger re-renders when shipping info changes
  const [shippingInfoChanged, setShippingInfoChanged] = useState(false);

  // Copy functionality
  const handleCopyWithFeedback = async (text: string, itemId: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedItems((prev) => new Set(prev).add(itemId));
      toast.success("Copied to clipboard!");

      setTimeout(() => {
        setCopiedItems((prev) => {
          const newSet = new Set(prev);
          newSet.delete(itemId);
          return newSet;
        });
      }, 2000);
    } else {
      toast.error("Failed to copy to clipboard");
    }
  };

  // CopyButton component with tick feedback
  const CopyButton = ({
    text,
    itemId,
    size = 15,
    className = "cursor-pointer",
  }: {
    text: string;
    itemId: string;
    size?: number;
    className?: string;
  }) => {
    const isCopied = copiedItems.has(itemId);

    return (
      <div
        className={className}
        onClick={() => handleCopyWithFeedback(text, itemId)}
      >
        {isCopied ? (
          <Check className={`h-${size} w-${size} text-green-600`} />
        ) : (
          <Copy
            className={`h-${size} w-${size} text-gray-400 hover:text-gray-600`}
          />
        )}
      </div>
    );
  };

  // Handle COD Change Approval checkbox click
  const handleCODApprovalCheckbox = (checked: boolean) => {
    if (!checked || codApproved) return;
    setShowCODApprovalModal(true);
  };

  // Handle COD Change Approval confirmation
  const handleCODApprovalConfirm = async () => {
    if (!orderData || codApproved) return;

    setShowCODApprovalModal(false);
    setIsApprovingCOD(true);
    try {
      const response = await fetch(
        `/api/admin/order-management/cod-change/${orderId}/approve`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCodApproved(true);
        toast.success("COD change approved successfully!");

        // Refresh the page to show updated data
        router.refresh();

        // Redirect back to COD change list after a short delay
        setTimeout(() => {
          router.push("/admin/order-management/cod-change");
        }, 2000);
      } else {
        toast.error(result.message || "Failed to approve COD change");
      }
    } catch (error) {
      console.error("Error approving COD change:", error);
      toast.error("Failed to approve COD change");
    } finally {
      setIsApprovingCOD(false);
    }
  };

  // Merge original products with updates for display
  const getUpdatedProducts = (): IOrderProduct[] => {
    const existingProducts = (orderData?.products || [])
      .map((p: any) => {
        const update = productUpdates[p.id];
        if (update?.isRemoved) return null;

        return {
          ...p,
          ...update,
        };
      })
      .filter((product): product is IOrderProduct => product !== null);

    // Add new products from productUpdates
    const newProducts: IOrderProduct[] = Object.entries(productUpdates)
      .filter(([id, updates]) => updates.isNewProduct && !updates.isRemoved)
      .map(([tempId, updates]) => ({
        id: tempId,
        name: updates.name || "Unknown Product",
        image: updates.image || "/placeholder.svg",
        variant: updates.variant || "No SKU",
        unitPrice: updates.unitPrice || 0,
        quantity: updates.quantity || 1,
        discount: updates.discount || 0,
        discountPercentage: updates.discountPercentage || 0,
        subtotal: updates.subtotal || 0,
      }));

    return [...existingProducts, ...newProducts];
  };

  const shippingInfoRef = useRef<CODShippingInformationCardRef>(null);

  // Callback when shipping info changes
  const handleShippingInfoChange = () => {
    setShippingInfoChanged(true);
  };

  // Helper function for note operations
  const handleNoteOperation = async (noteOrId: string, noteType: string) => {
    if (isUpdating || isPending) return;

    setIsUpdating(true);
    setUpdateError(null);
    let result;
    try {
      if (noteType === "order_note") {
        result = await addOrderNote(orderId, noteOrId);
      } else if (noteType === "staff_note") {
        result = await addStaffNote(orderId, noteOrId);
      } else if (noteType === "packing_note") {
        result = await addPackingNote(orderId, noteOrId);
      } else if (noteType === "customer_note") {
        result = await addCustomerNote(orderId, noteOrId);
      }

      if (result && !result.success) {
        setUpdateError(result.message || "Failed to update note");
        toast.error(result.message || "Failed to update note");
      } else {
        toast.success("Note updated successfully");
        startTransition(() => {
          router.refresh();
        });
      }
    } catch (error) {
      console.error("Note operation error:", error);
      setUpdateError("An unexpected error occurred");
      toast.error("Failed to update note");
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle status updates
  const handleStatusUpdate = async (
    newStatus: string,
    holdData?: {
      followUpDate?: string;
      followUpNote?: string;
      holdReason?: string;
      cancelReasonId?: string;
      cancelNote?: string;
    }
  ) => {
    if (!orderData || isUpdating || isPending) return;

    // Validate status transition
    if (
      !OrderUpdateService.isStatusTransitionAllowed(orderData.status, newStatus)
    ) {
      toast.error(
        `Cannot change status from ${orderData.status} to ${newStatus}`
      );
      return;
    }

    setIsUpdating(true);
    setUpdateError(null);

    try {
      const result = await updateOrderStatusWithRevalidation(
        orderId,
        newStatus,
        holdData
      );

      if (!result.success) {
        setUpdateError(result.message || "Failed to update status");
        toast.error(result.message || "Failed to update status");
      } else {
        toast.success("Status updated successfully");
        startTransition(() => {
          router.refresh();
        });
      }
    } catch (error) {
      console.error("Status update error:", error);
      setUpdateError("An unexpected error occurred");
      toast.error("Failed to update status");
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Update Status button click
  const handleUpdateStatusClick = async () => {
    if (!orderData || isUpdating || !shippingInfoRef.current) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      const shippingChanges = (shippingInfoRef.current as any)?.getChanges
        ? (shippingInfoRef.current as any).getChanges()
        : {};
      const hasShippingChanges = Object.keys(shippingChanges).length > 0;
      const hasProductChanges = Object.keys(productUpdates).length > 0;

      if (!hasShippingChanges && !hasProductChanges) {
        toast.info("No changes to update");
        setIsUpdating(false);
        return;
      }

      const updates: any = {};

      if (hasShippingChanges) {
        Object.assign(updates, shippingChanges);
      }

      if (hasProductChanges) {
        updates.products = productUpdates;
      }

      const result = await updateOrder(orderId, updates);

      if (!result.success) {
        setUpdateError(result.message || "Failed to update order");
        toast.error(result.message || "Failed to update order");
      } else {
        toast.success("Order updated successfully");
        setProductUpdates({});
        setShippingInfoChanged(false);
        startTransition(() => {
          router.refresh();
        });
      }
    } catch (error) {
      console.error("Update error:", error);
      setUpdateError("An unexpected error occurred");
      toast.error("Failed to update order");
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle product updates
  const handleProductUpdate = (
    productId: string,
    updates: Partial<IOrderProduct>
  ) => {
    setProductUpdates((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        ...updates,
      },
    }));
  };

  // Handle adding new products
  const handleProductAdd = (variant: any, quantity: number) => {
    const tempId = `temp_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const effectivePrice =
      variant.special_price && variant.special_price > 0
        ? variant.special_price
        : variant.regular_price;

    const subtotal = effectivePrice * quantity;

    const newProduct: IOrderProductUpdate = {
      name: variant.product?.title || `Product ${variant.SKU}`,
      image: getProductImage(variant),
      variant: variant.SKU || "No SKU",
      productVariantId: variant._id,
      quantity: quantity,
      unitPrice: effectivePrice,
      discount: 0,
      discountPercentage: 0,
      subtotal: subtotal,
      isNewProduct: true,
    };

    setProductUpdates((prev) => ({
      ...prev,
      [tempId]: {
        ...newProduct,
        isNewProduct: true,
      },
    }));
  };

  // Handle removing products
  const handleProductRemove = (productId: string) => {
    if (productId.startsWith("temp_")) {
      setProductUpdates((prev) => {
        const updated = { ...prev };
        delete updated[productId];
        return updated;
      });
    } else {
      setProductUpdates((prev) => ({
        ...prev,
        [productId]: {
          ...prev[productId],
          isRemoved: true,
        },
      }));
    }
  };

  // Check if there are pending changes
  const hasPendingChanges = () => {
    if (Object.keys(productUpdates).length > 0) return true;
    if (shippingInfoChanged) return true;
    return false;
  };

  const handlePrintInvoice = async () => {
    if (!orderData) return;
    const packagingNotes = await getLastPackagingNoteForInvoice(
      orderData.invoiceId || ""
    );
    const invoiceData: IPrintInvoiceData = {
      orderNumber: orderData.invoiceId || "N/A",
      invoiceNumber: orderData.invoiceId || "N/A",
      orderDate: orderData.createdAt || new Date().toISOString(),
      customer: {
        name: orderData.shippingAddress?.name || "N/A",
        phone: orderData.shippingAddress?.mobile || "N/A",
        email: orderData.shippingAddress?.email || undefined,
        address: orderData.shippingAddress?.address || "N/A",
        district: orderData.shippingAddress?.district || undefined,
        thana: orderData.shippingAddress?.thana || undefined,
      },
      items:
        orderData.products?.map((item) => ({
          name: item.name || "Product",
          sku: item.variant || "N/A",
          quantity: item.quantity || 0,
          unitPrice: item.unitPrice || 0,
          total:
            item.subTotal ||
            item.unitPrice * item.quantity - (item.discount || 0),
        })) || [],
      subtotal: orderData.orderSummary?.subTotal || 0,
      shippingCharge: orderData.orderSummary?.shippingCharge || 0,
      discount: orderData.orderSummary?.discountAmount || 0,
      total: orderData.orderSummary?.grandTotal || 0,
      dueAmount: orderData.orderSummary?.dueAmount || 0,
      paymentMethod:
        orderData.orderSummary?.dueAmount === 0
          ? "Paid"
          : orderData.orderSummary?.paymentMethod || "Cash on Delivery",
      paymentStatus:
        orderData.orderSummary?.dueAmount === 0
          ? "Paid"
          : orderData.orderSummary?.paidAmount > 0
          ? "Partial"
          : "Unpaid",
      paid: orderData.orderSummary?.paidAmount || 0,
      packagingNote: packagingNotes?.data?.content || "",
      orderNote:
        orderData.notes?.orderNotes?.length > 0
          ? orderData.notes.orderNotes[orderData.notes.orderNotes.length - 1]
              ?.content
          : orderData.orderSummary?.orderNote || undefined,
      staffNote:
        orderData.notes?.staffNotes?.length > 0
          ? orderData.notes.staffNotes[orderData.notes.staffNotes.length - 1]
              ?.content
          : orderData.orderSummary?.salesNote || undefined,
      courierName: orderData.courier || "Standard Delivery",
      // Courier tracking information
      courier: (orderData as any).courier || undefined,
      courierInvId: (orderData as any).courier_inv_id || undefined,
      steadfastConsignmentId:
        (orderData as any).steadfast_consignment_id || undefined,
      steadfastTrackingCode:
        (orderData as any).steadfast_tracking_code || undefined,
      pathaoConsignmentId: (orderData as any).pathao_consignment_id || undefined,
    };

    setTimeout(() => {
      printInvoice(invoiceData, invoiceSettings, "invoice");
    }, 100);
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

  return (
    <div className="min-h-screen">
      <div className="">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold text-gray-900">
                  COD Change Order - {orderData.invoiceId}
                </h1>
                <CopyButton
                  text={`
${orderData.shippingAddress?.name || ""} 
${orderData.shippingAddress?.address || ""} 
${orderData.shippingAddress?.mobile || ""} 
-------------------------------------
${
  orderData.products
    ?.map((item) => {
      return `${item.name} - ${item.variant} - Qty: ${item.quantity} - Price: ${item.unitPrice}`;
    })
    .join("\n") || ""
}
-------------------------------------
Shipping: ${orderData.orderSummary?.shippingCharge ?? "N/A"}
Total: ${orderData.orderSummary?.grandTotal ?? "N/A"}
Paid: ${orderData.orderSummary?.paidAmount ?? "N/A"}
Due: ${orderData.orderSummary?.dueAmount ?? "N/A"}
`}
                  itemId={`cod-order-details-${orderData.id}`}
                  size={4}
                />
              </div>
              <p className="text-gray-600 mt-1">
                Created on {new Date(orderData.createdAt).toLocaleDateString()}
                {(orderData as any).cod_changed_at && (
                  <span className="ml-2 text-orange-600">
                    • COD Changed on{" "}
                    {new Date(
                      (orderData as any).cod_changed_at
                    ).toLocaleDateString()}
                  </span>
                )}
                {isUpdating && (
                  <span className="ml-2 text-blue-600 text-sm">
                    (Updating...)
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Badge className={getStatusColor(orderData.status)}>
                {orderData.status.toUpperCase()}
              </Badge>

              {/* COD Change Approval Section */}
              <div className="flex items-center gap-3 px-4 py-2 bg-orange-50 border-2 border-orange-300 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="cod-approval"
                    checked={codApproved}
                    onCheckedChange={handleCODApprovalCheckbox}
                    disabled={codApproved || isApprovingCOD}
                    className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                  />
                  <label
                    htmlFor="cod-approval"
                    className={`text-sm font-medium cursor-pointer ${
                      codApproved ? "text-green-700" : "text-orange-700"
                    }`}
                  >
                    {codApproved ? (
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        COD Change Approved
                      </span>
                    ) : (
                      "Approve COD Change"
                    )}
                  </label>
                </div>
                {codApproved && (orderData as any).cod_change_approved_at && (
                  <span className="text-xs text-gray-600">
                    on{" "}
                    {new Date(
                      (orderData as any).cod_change_approved_at
                    ).toLocaleDateString()}
                    {(orderData as any).cod_change_approved_by && (
                      <span className="ml-1">
                        by{" "}
                        {(orderData as any).cod_change_approved_by.name ||
                          "Admin"}
                      </span>
                    )}
                  </span>
                )}
              </div>

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.ORDER.PRINT_SELECTED}
              >
                <Button variant="outline" onClick={handlePrintInvoice}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print Invoice
                </Button>
              </StrictUserPermissionsWrapper>
              <Button
                disabled={isUpdating || isPending}
                onClick={handleUpdateStatusClick}
                variant={hasPendingChanges() ? "default" : "secondary"}
              >
                <Save className="h-4 w-4 mr-2" />
                {isUpdating || isPending
                  ? "Updating..."
                  : hasPendingChanges()
                  ? "Update Order (Changes Pending)"
                  : "Update Order"}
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
            <CODShippingInformationCard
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
                thana: orderData.shippingAddress?.thana || "",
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
              dropdownData={dropdownData}
              onChange={handleShippingInfoChange}
            />

            {/* Courier Success Rate */}
            {(orderData as any).courierSuccessRate &&
              Array.isArray((orderData as any).courierSuccessRate) &&
              (orderData as any).courierSuccessRate.length > 0 && (
                <CODCourierSuccessRateSection
                  courierSuccessRates={(orderData as any).courierSuccessRate}
                />
              )}

            {/* Products Table */}
            <CODOrderProductsTable
              orderId={orderId}
              products={getUpdatedProducts()}
              onProductUpdate={handleProductUpdate}
              onProductAdd={handleProductAdd}
              onProductRemove={handleProductRemove}
            />

            {/* Packing Notes */}
            <CODPackingNotesSection
              orderId={orderId}
              notes={orderData.notes?.packingNotes || []}
              onAddNote={(note: string) =>
                handleNoteOperation(note, "packing_note")
              }
            />

            {/* Staff Notes */}
            <CODStaffNotesSection
              orderId={orderId}
              notes={orderData.notes?.staffNotes || []}
              onAddNote={(note: string) =>
                handleNoteOperation(note, "staff_note")
              }
            />

            {/* Employee Activity */}
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.VIEW_ACTIVITY}
            >
              <CODEmployeeActivitySectionContainer
                employeeActivity={employeeActivity.data || []}
              />
            </StrictUserPermissionsWrapper>
          </div>

          {/* Sidebar - Right Column */}
          <div className="lg:col-span-1 space-y-6">
            {/* Order Summary */}
            <CODOrderSummarySidebar
              orderData={orderData as any}
              onStatusUpdate={handleStatusUpdate}
              cancelReasons={cancelReasons}
            />

            {/* Order Notes */}
            <CODOrderNotesSection
              orderId={orderId}
              notes={orderData.notes?.orderNotes || []}
              onAddNote={(note: string) =>
                handleNoteOperation(note, "order_note")
              }
            />

            {/* Payments Section */}
            <StrictUserPermissionsWrapper
              permission={[
                PERMISSIONS.ORDER.PAYMENTS,
                PERMISSIONS.ORDER.ADD_PAYMENT,
              ]}
            >
              <CODOrderPaymentsSection
                orderId={orderId}
                payments={paymentHistory.data || []}
              />
            </StrictUserPermissionsWrapper>
          </div>
        </div>
      </div>

      {/* COD Approval Confirmation Modal */}
      <AlertDialog
        open={showCODApprovalModal}
        onOpenChange={setShowCODApprovalModal}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm COD Change Approval</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this COD change request?
              <br />
              <br />
              <span className="font-semibold">Order ID:</span>{" "}
              {orderData.invoiceId}
              <br />
              <span className="font-semibold">Customer:</span>{" "}
              {orderData.shippingAddress?.name}
              <br />
              <br />
              This action cannot be undone. The order will be marked as COD
              approved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isApprovingCOD}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCODApprovalConfirm}
              disabled={isApprovingCOD}
              className="bg-green-600 hover:bg-green-700"
            >
              {isApprovingCOD ? "Approving..." : "Yes, Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
