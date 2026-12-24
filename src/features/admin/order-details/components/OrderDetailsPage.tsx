"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Printer,
  Save,
  SkipForward,
  Copy,
  Check,
  MessageSquareWarning,
} from "lucide-react";
import { OrderUpdateService } from "../services/orderUpdateService";
import { toast } from "sonner";
import { ShippingInformationCard } from "./ShippingInformationCard";
import { CourierSuccessRateSection } from "./CourierSuccessRateSection";
import { OrderProductsTable } from "./OrderProductsTable";
import { OrderSummarySidebar } from "./OrderSummarySidebar";
import { CourierNoteSection } from "./CourierNoteSection";
import { CourierUnlinkHistorySection } from "./CourierUnlinkHistorySection";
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
import { updateOrder } from "../server/updateOrder";
import type {
  IOrderDetailsProps,
  IOrderProduct,
  IOrderProductUpdate,
} from "../types/order-details";
import { CustomerFeedbackSection } from "./CustomerFeedbackSection";
import { PackingNotesSection } from "./PackingNotesSection";
import { StaffNotesSection } from "./StaffNotesSection";
import { getStatusColor } from "../utils/orderDetailsUtil";
import { ShippingInformationCardRef } from "../types/shippingInformationType";
import { printInvoice } from "../../invoice/lib/printInvoice";
import { IPrintInvoiceData } from "../../invoice/lib/invoiceUtils";
import { getProductImage } from "../types/product-variant";
import { fetchNextOrderId } from "../server/nextOrder";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { useCan } from "@/hook/useCan";
import { copyToClipboard } from "@/utils/copyUtils";
import { getLastPackagingNoteForInvoice } from "../../invoice/server/getLastPackagingNoteForInvoice";
import { CrossSellBadge } from "@/components/Shared/CrossSellBadge";
import { BumpOrderBadge } from "@/components/Shared/BumpOrderBadge";
import { CreateComplaintDialog } from "@/features/admin/support/complaint/components/CreateComplaintDialog";
import { CustomerComplaintHistorySection } from "./CustomerComplaintHistorySection";
import { SpinRewardSection } from "./SpinRewardSection";

export function OrderDetailsPage({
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
  // Latest saved courier note (notes come newest-first), e.g. the one entered
  // on the create order page. Pre-fills the Courier Note box so it is shown
  // and sent to the courier without retyping.
  const savedCourierNote: string =
    orderData?.notes?.courierNotes?.[0]?.content || "";
  const [courierNote, setCourierNote] = useState<string>(savedCourierNote);
  const [isComplaintDialogOpen, setIsComplaintDialogOpen] = useState(false);
  // Bumped after a complaint is created so the history section re-fetches.
  const [complaintHistoryToken, setComplaintHistoryToken] = useState(0);

  // Debug: Log orderData received by OrderDetailsPage
  console.log("🔍 OrderDetailsPage received orderData:", {
    invoiceId: orderData?.invoiceId,
    is_bump_order: orderData?.is_bump_order,
    parent_order_id: orderData?.parent_order_id,
    parent_order_id_type: typeof orderData?.parent_order_id,
    parent_order: orderData?.parent_order,
  });
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());
  const can = useCan();
  const canCopy = can(PERMISSIONS.ORDER.COPY_INFORMATION);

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

      // Reset the tick after 2 seconds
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
    if (!canCopy) return null;

    return (
      <div
        className={`${className} ${isCopied ? "text-green-600" : ""}`}
        onClick={() => handleCopyWithFeedback(text, itemId)}
      >
        {isCopied ? (
          <Check
            size={size}
            className="animate-in fade-in-0 zoom-in-95 duration-200"
          />
        ) : (
          <Copy size={size} />
        )}
      </div>
    );
  };

  // Merge original products with updates for display
  const getUpdatedProducts = (): IOrderProduct[] => {
    const existingProducts = (orderData?.products || [])
      .map((p: any) => {
        const updates = productUpdates[p.id] || {};

        // Skip removed products
        if (updates.isRemoved) return null;

        return {
          id: p.id,
          name: p.name,
          image: p.image,
          variant: p.variant,
          unitPrice: updates.unitPrice ?? p.unitPrice,
          quantity: updates.quantity ?? p.quantity,
          discount: updates.discount ?? p.discount,
          discountPercentage:
            updates.discountPercentage ??
            (p.unitPrice * p.quantity > 0
              ? (p.discount / (p.unitPrice * p.quantity)) * 100
              : 0),
          subtotal: updates.subtotal ?? p.subTotal,
          // Include return fields from original product data
          returnQuantity: p.returnQuantity || 0,
          returnStatus: p.returnStatus || "none",
          returnReason: p.returnReason || "",
          returnDate: p.returnDate || "",
          // Include attributes from original product data
          attributes: p.attributes || [],
        } as IOrderProduct;
      })
      .filter((product): product is IOrderProduct => product !== null); // Type guard to filter out nulls

    // Add new products from productUpdates
    const newProducts: IOrderProduct[] = Object.entries(productUpdates)
      .filter(([id, updates]) => updates.isNewProduct && !updates.isRemoved)
      .map(([tempId, updates]) => ({
        id: tempId,
        name: updates.name || "Unknown Product", // Use actual product name
        image: updates.image || "/placeholder.svg", // Use actual product image
        variant: updates.variant || "No SKU", // Use actual SKU
        unitPrice: updates.unitPrice || 0,
        quantity: updates.quantity || 1,
        discount: updates.discount || 0,
        discountPercentage: updates.discountPercentage || 0,
        subtotal: updates.subtotal || 0,
        // Include attributes from the variant
        attributes: updates.attributes || [],
      }));

    return [...existingProducts, ...newProducts];
  };

  const shippingInfoRef = useRef<ShippingInformationCardRef>(null);

  // Callback when shipping info changes
  const handleShippingInfoChange = () => {
    setShippingInfoChanged(true);
  };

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
  const handleStatusUpdate = async (
    newStatus: string,
    holdData?: {
      followUpDate?: string;
      followUpNote?: string;
      holdReason?: string;
      cancelReasonId?: string;
      cancelNote?: string;
    },
  ) => {
    if (!orderData || isUpdating || isPending) return;

    // Validate status transition
    if (
      !OrderUpdateService.isStatusTransitionAllowed(orderData.status, newStatus)
    ) {
      const allowedStatuses = OrderUpdateService.getAllowedStatusTransitions(
        orderData.status,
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
        newStatus,
        holdData,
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

    setIsUpdating(true);
    setUpdateError(null);

    try {
      // Get pending changes from shipping information card
      const shippingChanges = shippingInfoRef.current.getPendingChanges();

      // Prepare the update payload
      const updatePayload: any = {};

      // 1. Collect customer updates
      const customerUpdates: any = {};

      if (
        shippingChanges.customer.name !==
        (orderData.shippingAddress?.name || "")
      ) {
        customerUpdates.name = shippingChanges.customer.name;
      }

      if (
        shippingChanges.customer.phone !==
        (orderData.shippingAddress?.mobile || "")
      ) {
        customerUpdates.phone = shippingChanges.customer.phone;
      }

      if (
        shippingChanges.customer.alternativePhone !==
        (orderData.shippingAddress?.alternativeNumber || "")
      ) {
        customerUpdates.alternative_phone =
          shippingChanges.customer.alternativePhone;
      }

      if (
        shippingChanges.customer.email !==
        (orderData.shippingAddress?.email || "")
      ) {
        customerUpdates.email = shippingChanges.customer.email;
      }

      if (
        shippingChanges.customer.dateOfBirth !==
        (orderData.shippingAddress?.dateOfBirth || "")
      ) {
        // Convert DD/MM/YYYY to ISO date format if provided
        const dobInput = shippingChanges.customer.dateOfBirth;
        if (dobInput) {
          try {
            // Parse DD/MM/YYYY format
            const parts = dobInput.split("/");
            if (parts.length === 3) {
              const [day, month, year] = parts;
              const isoDate = `${year}-${month}-${day}`;
              const parsedDate = new Date(isoDate);
              if (!isNaN(parsedDate.getTime())) {
                customerUpdates.date_of_birth = parsedDate;
              }
            }
          } catch (error) {
            console.error("Invalid date format for DOB:", error);
          }
        } else {
          customerUpdates.date_of_birth = null; // Clear DOB if empty
        }
      }

      if (Object.keys(customerUpdates).length > 0) {
        updatePayload.customer = customerUpdates;
      }

      // 2. Collect order-level changes (tags, source, shipping address)
      const orderUpdates: any = {};

      if (
        shippingChanges.shippingAddress.address !==
        (orderData.shippingAddress?.address || "")
      ) {
        orderUpdates.shipping_address = shippingChanges.shippingAddress.address;
      }

      if (
        shippingChanges.shippingAddress.district !==
        (orderData.shippingAddress?.district || "")
      ) {
        orderUpdates.district = shippingChanges.shippingAddress.district;
      }

      if (
        shippingChanges.shippingAddress.district !==
        (orderData.shippingAddress?.district || "")
      ) {
        orderUpdates.district = shippingChanges.shippingAddress.district;
      }

      if (
        shippingChanges.shippingAddress.thana !==
        (orderData.shippingAddress?.thana || "")
      ) {
        orderUpdates.thana = shippingChanges.shippingAddress.thana;
      }

      if (
        shippingChanges.tags.orderTag &&
        shippingChanges.tags.orderTag !== (orderData.orderTag?._id || "")
      ) {
        orderUpdates.order_tag = shippingChanges.tags.orderTag;
      }

      if (
        shippingChanges.tags.customerTag &&
        shippingChanges.tags.customerTag !== (orderData.customerTag?._id || "")
      ) {
        orderUpdates.customer_tag = shippingChanges.tags.customerTag;
      }

      if (
        shippingChanges.orderSource &&
        shippingChanges.orderSource !== (orderData.orderSource?._id || "")
      ) {
        orderUpdates.order_source = shippingChanges.orderSource;
      }

      if (Object.keys(orderUpdates).length > 0) {
        updatePayload.order = orderUpdates;
      }

      // 3. Collect product/item updates
      const itemUpdates: any[] = [];
      const itemsToAdd: any[] = [];
      const itemsToRemove: string[] = [];

      Object.entries(productUpdates).forEach(([productId, updates]) => {
        if (updates.isRemoved) {
          // Only add to remove list if it's not a temporary product
          if (!productId.startsWith("temp_")) {
            itemsToRemove.push(productId);
          }
        } else if (updates.isNewProduct) {
          // Handle new products
          itemsToAdd.push({
            product_variant_id: updates.productVariantId,
            quantity: updates.quantity || 1,
            unit_price: updates.unitPrice || 0,
            discount_amount: updates.discount || 0,
          });
        } else if (Object.keys(updates).length > 0) {
          // Handle existing product updates
          itemUpdates.push({
            _id: productId,
            ...(updates.quantity !== undefined && {
              quantity: updates.quantity,
            }),
            ...(updates.unitPrice !== undefined && {
              unit_price: updates.unitPrice,
            }),
            ...(updates.discount !== undefined && {
              discount_amount: updates.discount,
            }),
          });
        }
      });

      if (
        itemUpdates.length > 0 ||
        itemsToAdd.length > 0 ||
        itemsToRemove.length > 0
      ) {
        updatePayload.items = {
          ...(itemUpdates.length > 0 && { update: itemUpdates }),
          ...(itemsToAdd.length > 0 && { add: itemsToAdd }),
          ...(itemsToRemove.length > 0 && { remove: itemsToRemove }),
        };
      }

      // 3. Only proceed if there are actual changes
      if (Object.keys(updatePayload).length === 0) {
        toast.success("No changes to update");
        return;
      }
      // 4. Call the server action
      const result = await updateOrder(orderData.id, updatePayload);

      if (result.success) {
        toast.success(result.message || "Order updated successfully");

        // Clear the local updates
        setProductUpdates({});
        setShippingInfoChanged(false);

        // Refresh the page data
        startTransition(() => {
          router.refresh();
        });
      } else {
        setUpdateError(result.error || "Failed to update order");
        toast.error(result.error || "Failed to update order");
      }
    } catch (error) {
      console.error("Error updating order:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to update order information";
      setUpdateError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle product updates from OrderProductsTable
  const handleProductUpdate = (
    productId: string,
    updates: Partial<IOrderProduct>,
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
    // Generate a temporary ID for the new product
    const tempId = `temp_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Get effective price (special price if available, otherwise regular price)
    const effectivePrice =
      variant.special_price && variant.special_price > 0
        ? variant.special_price
        : variant.regular_price;

    // Calculate subtotal (no discount initially)
    const subtotal = effectivePrice * quantity;

    // Create new product object with proper display data
    const newProduct: IOrderProductUpdate = {
      // Display information for the product table
      name: variant.product?.title || `Product ${variant.SKU}`,
      image: getProductImage(variant),
      variant: variant.SKU || "No SKU",

      // This will be handled by the server
      productVariantId: variant._id,
      quantity: quantity,
      unitPrice: effectivePrice,
      discount: 0,
      discountPercentage: 0,
      subtotal: subtotal,
      isNewProduct: true,
      // Include attributes from the variant
      attributes: variant.attributes || [],
    };

    // Add to product updates with special flag for new items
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
    // If it's a temporary/new product, just remove from updates
    if (productId.startsWith("temp_")) {
      setProductUpdates((prev) => {
        const updated = { ...prev };
        delete updated[productId];
        return updated;
      });
    } else {
      // For existing products, mark for removal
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
    // Check for product updates
    if (Object.keys(productUpdates).length > 0) {
      return true;
    }

    // Check for shipping info changes using state
    if (shippingInfoChanged) {
      return true;
    }

    return false;
  };
  const handlePrintInvoice = async () => {
    if (!orderData) {
      toast.error("Order data not available for printing");
      return;
    }
    const packagingNotes = await getLastPackagingNoteForInvoice(
      orderData.invoiceId || "",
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
          attributes:
            item.attributes && item.attributes.length > 0
              ? item.attributes
              : undefined,
        })) || [],
      subtotal: orderData.orderSummary?.subTotal || 0,
      shippingCharge: orderData.orderSummary?.shippingCharge || 0,
      discount:
        (orderData.orderSummary?.discountAmount || 0) +
        ((orderData.orderSummary as any)?.couponDiscount || 0),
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
      courierNote:
        orderData.notes?.courierNotes?.length > 0
          ? orderData.notes.courierNotes[0]?.content
          : undefined,
    };

    // Update print status in databased
    try {
      const response = await fetch("/api/admin/orders/print-status", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderIds: [orderData.id],
          is_printed: true,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update print status");
      }

      // Print the invoice
      setTimeout(() => {
        printInvoice(invoiceData, invoiceSettings, "invoice");
      }, 100);

      // Refresh the page data to show updated print status
      router.refresh();
    } catch (error) {
      console.error("Error updating print status:", error);
      toast.error("Failed to update print status");
    }
  };

  const handleNextOrder = async (currentOrderId: string) => {
    try {
      const result = await fetchNextOrderId(currentOrderId);

      if (result.success && result.nextOrderId) {
        router.push(`/admin/order-management/${result.nextOrderId}`);
      } else if (result.message) {
        // Show the message to user as toast
        toast.info(result.message);
      } else {
        toast.error("Unable to navigate to next order");
      }
    } catch (error) {
      console.error("Error navigating to next order:", error);
      toast.error("Failed to navigate to next order");
    } finally {
      // Any cleanup if necessary
      router.refresh();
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
  return (
    <div className="min-h-screen ">
      <div className="">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold text-gray-900">
                  Order Details - {orderData.invoiceId}
                </h1>
                {/* <CopyButton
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
                  itemId={`order-details-${orderData.id}`}
                  size={16}
                /> */}
                <CopyButton
                  text={orderData.invoiceId || ""}
                  itemId={`order-details-${orderData.id}`}
                  size={16}
                />
              </div>
              <p className="text-gray-600 mt-1">
                Created on{" "}
                {new Date(orderData.createdAt).toLocaleString("en-US", {
                  timeZone: "Asia/Dhaka",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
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

              {/* Cross-Sell Badge */}
              <CrossSellBadge
                hasAdditionalProducts={orderData.has_additional_products}
                saleType={orderData.sale_type}
                additionalProductsAmount={orderData.additional_products_amount}
              />

              {/* Bump Order Badge */}
              <BumpOrderBadge
                isBumpOrder={orderData.is_bump_order}
                parentOrderId={orderData.parent_order_id}
                parentOrderInvoiceId={orderData.parent_order?.invoice_id}
              />

              {/* 🎁 Spin & Win indicator — tells the agent at a glance that
                  this order carries a campaign reward. */}
              {orderData.has_spin_reward && orderData.spin_reward && (
                <Badge className="border-primary/30 bg-primary/10 text-primary">
                  🎁 Spin &amp; Win
                  {orderData.spin_reward.reward_type === "free_product"
                    ? " Free Product"
                    : ""}
                </Badge>
              )}

              {/* Hold Status Indicator */}
              {orderData.status === "hold" && (
                <div className="flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-800 rounded-lg border border-amber-300">
                  <svg
                    className="h-4 w-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="text-sm font-medium">
                    On Hold
                    {/* Future implementation will show follow-up date:
                    {orderData.follow_up_date && (
                      <span> - Follow up: {new Date(orderData.follow_up_date).toLocaleDateString()}</span>
                    )}
                    */}
                  </span>
                </div>
              )}

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.COMPLAINT.CREATE}
              >
                <Button
                  variant="outline"
                  onClick={() => setIsComplaintDialogOpen(true)}
                >
                  <MessageSquareWarning className="h-4 w-4" />
                  Create Complaint
                </Button>
              </StrictUserPermissionsWrapper>

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.ORDER.PRINT_SELECTED}
              >
                {orderData?.is_printed ? (
                  <div className="relative group">
                    <Button
                      variant="outline"
                      onClick={handlePrintInvoice}
                      className="border-primary  hover:bg-primary/10"
                    >
                      <Printer className="h-4 w-4  fill-primary" />
                      Print Invoice
                    </Button>
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 text-xs text-white bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
                      <div className="text-center">
                        <div className="font-semibold text-green-400">
                          Already Printed
                        </div>
                        {orderData?.printed_at && (
                          <div className="text-gray-200 mt-1">
                            <div>
                              📅{" "}
                              {new Date(
                                orderData.printed_at,
                              ).toLocaleDateString()}
                            </div>
                            <div>
                              🕒{" "}
                              {new Date(
                                orderData.printed_at,
                              ).toLocaleTimeString()}
                            </div>
                          </div>
                        )}
                        {orderData?.printed_by && (
                          <div className="text-blue-300 mt-1">
                            👤 By:{" "}
                            {typeof orderData.printed_by === "object"
                              ? (orderData.printed_by as any)?.name || "Admin"
                              : "Admin"}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <Button variant="outline" onClick={handlePrintInvoice}>
                    <Printer className="h-4 w-4 " />
                    Print Invoice
                  </Button>
                )}
              </StrictUserPermissionsWrapper>
              <Button
                disabled={isUpdating || isPending}
                onClick={handleUpdateStatusClick}
                variant={hasPendingChanges() ? "default" : "secondary"}
              >
                <Save className="h-4 w-4 " />
                {isUpdating || isPending
                  ? "Updating..."
                  : hasPendingChanges()
                    ? "Update Order (Changes Pending)"
                    : "Update Order"}
              </Button>
              <Button
                variant="default"
                onClick={() => handleNextOrder(orderData.id)}
              >
                Next Order
                <SkipForward />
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-5">
          {/* Main Content - Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* 🎁 Spin & Win reward breakdown */}
            {orderData.has_spin_reward && orderData.spin_reward && (
              <SpinRewardSection
                spinReward={orderData.spin_reward}
                shippingCharge={orderData.orderSummary?.shippingCharge || 0}
                grandTotal={orderData.orderSummary?.grandTotal || 0}
              />
            )}

            {/* Shipping Information */}
            <ShippingInformationCard
              ref={shippingInfoRef}
              orderId={orderData.id}
              pathaoLocation={orderData.pathao_location || null}
              customer={{
                name: orderData.shippingAddress?.name || "",
                phone: orderData.shippingAddress?.mobile || "",
                alternativePhone:
                  orderData.shippingAddress?.alternativeNumber || undefined,
                email: orderData.shippingAddress?.email || undefined,
                dateOfBirth: orderData.shippingAddress?.dateOfBirth || undefined,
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
              totalOrders={orderData.shippingAddress?.totalOrders}
              completedDelivered={orderData.shippingAddress?.completedDelivered}
              customerId={orderData.shippingAddress?.customerId}
              dropdownData={dropdownData}
              onChange={handleShippingInfoChange}
            />

            {/* Courier Success Rate */}
            {orderData.courierSuccessRates && (
              <CourierSuccessRateSection
                courierSuccessRates={Object.entries(
                  orderData.courierSuccessRates,
                )
                  .filter(([k]) =>
                    [
                      "pathao",
                      "steadfast",
                      "redx",
                      "paperfly",
                      "all",
                      "customer",
                    ].includes(k),
                  )
                  .map(([k, v]: any) => {
                    // Handle special display names
                    let courierName = k.charAt(0).toUpperCase() + k.slice(1);
                    let color =
                      v.percentage > 80
                        ? "green"
                        : v.percentage > 50
                          ? "yellow"
                          : "red";

                    if (k === "all") {
                      courierName = "All Couriers";
                      color = "blue"; // Different color for overall stats
                    } else if (k === "customer") {
                      courierName = "HolyGift";
                      color = "gray"; // Different color for customer stats
                    }

                    return {
                      courierName,
                      total: v.total,
                      success: v.success,
                      failed: v.failed,
                      successRate: v.percentage,
                      color,
                    };
                  })}
              />
            )}

            {/* Order Products */}
            <OrderProductsTable
              products={getUpdatedProducts()}
              orderId={orderId}
              onProductUpdate={handleProductUpdate}
              onProductAdd={handleProductAdd}
              onProductRemove={handleProductRemove}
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

            {/* Customer Complaint History */}
            <StrictUserPermissionsWrapper
              permission={[
                PERMISSIONS.COMPLAINT.VIEW_CUSTOMER_HISTORY,
                PERMISSIONS.COMPLAINT.VIEW,
                PERMISSIONS.COMPLAINT.VIEW_ALL,
              ]}
            >
              <CustomerComplaintHistorySection
                customerPhone={orderData.shippingAddress?.mobile}
                customerName={orderData.shippingAddress?.name}
                currentOrderInvoiceId={orderData.invoiceId}
                refreshToken={complaintHistoryToken}
              />
            </StrictUserPermissionsWrapper>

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
                steadfast_tracking_link:
                  orderData.steadfast_tracking_link || null,
                pathao_consignment_id: orderData.pathao_consignment_id || null,
                pathao_status: orderData.pathao_status || null,
                pathao_delivery_fee: orderData.pathao_delivery_fee ?? null,
                pathao_sent_at: orderData.pathao_sent_at || null,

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
                  couponDiscount:
                    (orderData.orderSummary as any)?.couponDiscount || 0,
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
                employeeActivity: [],
                statusTracking: orderData.statusTracking || [],
              }}
              onStatusUpdate={handleStatusUpdate}
              cancelReasons={cancelReasons}
              courierNote={courierNote}
              savedCourierNote={savedCourierNote}
            />
            {/* Courier Unlink History */}
            <CourierUnlinkHistorySection
              history={orderData.courier_unlink_history || []}
            />
            {/* Courier Note */}
            <CourierNoteSection
              orderId={orderId}
              initialNote={savedCourierNote}
              onNoteChange={setCourierNote}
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
            <StrictUserPermissionsWrapper
              permission={[
                PERMISSIONS.ORDER.PAYMENTS,
                PERMISSIONS.ORDER.ADD_PAYMENT,
              ]}
            >
              <OrderPaymentsSection
                payments={paymentHistory.data || []}
                orderId={orderId}
              />
            </StrictUserPermissionsWrapper>
          </div>
        </div>
        {/* Employee Activity */}
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.ORDER.VIEW_ACTIVITY}
        >
          <EmployeeActivitySectionContainer
            employeeActivity={employeeActivity.data || []}
          />
        </StrictUserPermissionsWrapper>

        {/* Create Complaint — customer and order are already known here, so the
            existing complaint dialog is opened with both pre-filled and locked. */}
        <CreateComplaintDialog
          open={isComplaintDialogOpen}
          onOpenChange={setIsComplaintDialogOpen}
          prefill={{
            customer_name: orderData.shippingAddress?.name || "",
            customer_number: orderData.shippingAddress?.mobile || "",
            customer_email: orderData.shippingAddress?.email || "",
            order_invoice_id: orderData.invoiceId || "",
          }}
          lockPrefilledFields
          onSuccess={() => setComplaintHistoryToken((token) => token + 1)}
        />
      </div>
    </div>
  );
}
