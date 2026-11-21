"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Receipt,
  Truck,
  Package,
  Edit3,
  Save,
  X,
  EditIcon,
  XIcon,
  Info,
  Unlink,
  Calendar as CalendarIcon,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { IOrderDetailsData } from "../types/order-details";
import { ICancelReason } from "@/features/admin/generalSettings/cancelReason/types/cancelReasonTypes";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import {
  sendToSteadFast,
  getSteadfastAccounts,
} from "../actions/sendToSteadFast";
import { getPathaoAccounts, sendToPathao } from "../actions/sendToPathao";
import { formatCurrency, formatDate } from "../utils/orderDetailsUtil";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { updateOrderSummary } from "../server/updateOrderSummary";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { useSession } from "next-auth/react";
import { useUserPermissionsStore } from "@/store/user-permission-store";
import { PERMISSIONS } from "../../permission/lib/constants";
import { CrossSellBadge } from "@/components/Shared/CrossSellBadge";
import { UnlinkCourierDialog } from "@/features/admin/order-management/orders/components/UnlinkCourierDialog";
import { steadfastTrackingUrl } from "@/lib/delivery/steadfastTracking";

// Status dropdown options + labels come from the order-status registry
// (built-ins + custom statuses). Transition legality is resolved with the
// same effective map the update APIs enforce server-side (plan §8/§9).

interface OrderSummarySidebarProps {
  orderData: IOrderDetailsData;
  cancelReasons: ICancelReason[];
  courierNote?: string;
  /** Latest courier note already saved on the order (pre-fills courierNote) */
  savedCourierNote?: string;
  onStatusUpdate: (
    status: string,
    holdData?: {
      followUpDate?: string;
      followUpNote?: string;
      holdReason?: string;
      cancelReasonId?: string;
      cancelNote?: string;
    }
  ) => void;
}

export function OrderSummarySidebar({
  orderData,
  cancelReasons,
  courierNote = "",
  savedCourierNote = "",
  onStatusUpdate,
}: OrderSummarySidebarProps) {
  const router = useRouter();
  // The note is pre-filled from the saved courier note; only store a new
  // courier_note when the text was actually changed, so re-sending doesn't
  // pile up duplicate notes.
  const courierNoteToSave =
    courierNote.trim() && courierNote.trim() !== savedCourierNote.trim()
      ? courierNote
      : undefined;
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<string>(orderData.status);
  // const [statusNote, setStatusNote] = useState("");

  // Hold-specific state
  const [followUpDate, setFollowUpDate] = useState<Date | undefined>(undefined);
  const [followUpNote, setFollowUpNote] = useState("");

  // Cancel-specific state
  const [selectedCancelReason, setSelectedCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  const [holdReason, setHoldReason] = useState("");

  // Editable pricing fields
  const [isEditingPricing, setIsEditingPricing] = useState(false);
  const [discount, setDiscount] = useState(
    orderData.pricing.discount.toString()
  );
  const [shippingCharge, setShippingCharge] = useState(
    orderData.pricing.shippingCharge.toString()
  );
  const [courierCharge, setCourierCharge] = useState("0"); // New field for courier charge

  // Steadfast courier state
  const [isSendingToSteadfast, setIsSendingToSteadfast] = useState(false);
  const [steadfastAccounts, setSteadfastAccounts] = useState<
    Array<{ id: string; account_name: string; account_label?: string }>
  >([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);

  // Pathao courier state
  const [isSendingToPathao, setIsSendingToPathao] = useState(false);
  const [pathaoAccounts, setPathaoAccounts] = useState<
    Array<{
      id: string;
      account_name: string;
      account_label?: string;
      sandbox?: boolean;
    }>
  >([]);
  const [selectedPathaoAccountId, setSelectedPathaoAccountId] =
    useState<string>("");

  // Unlink-from-courier dialog (single order)
  const [isUnlinkDialogOpen, setIsUnlinkDialogOpen] = useState(false);

  // Fetch Steadfast accounts when component mounts or order status changes to confirmed
  useEffect(() => {
    if (orderData.status.toLowerCase() === "confirmed") {
      fetchSteadfastAccounts();
      getPathaoAccounts().then((response) => {
        const accounts = response?.data?.accounts || [];
        setPathaoAccounts(accounts);
        if (accounts.length > 0) {
          setSelectedPathaoAccountId((current) => current || accounts[0].id);
        }
      });
    }
  }, [orderData.status]);

  const fetchSteadfastAccounts = async () => {
    setIsLoadingAccounts(true);
    try {
      const response = await getSteadfastAccounts();
      if (response?.success && response?.data?.accounts) {
        setSteadfastAccounts(response.data.accounts);
        // Auto-select first account if available
        if (response.data.accounts.length > 0 && !selectedAccountId) {
          setSelectedAccountId(response.data.accounts[0].id);
        }
      }
    } catch (error) {
      console.error("Error fetching Steadfast accounts:", error);
    } finally {
      setIsLoadingAccounts(false);
    }
  };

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

  // Permission helpers
  const { data: session } = useSession();
  const { permissionsMap } = useUserPermissionsStore();
  const isSuperAdmin = session?.user?.role === "superadmin";

  const requiredPermissionForStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return PERMISSIONS.ORDER.PENDING as string;
      case "processing":
        return PERMISSIONS.ORDER.PROCESSING as string;
      case "confirmed":
        return PERMISSIONS.ORDER.CONFIRMED as string;
      case "hold":
        return PERMISSIONS.ORDER.HOLD as string;
      case "cancelled":
      case "canceled":
        return PERMISSIONS.ORDER.CANCELED as string;
      case "not_responding":
        return PERMISSIONS.ORDER.NOT_RESPONDING as string;
      case "in_courier":
        return PERMISSIONS.ORDER.IN_COURIER as string;
      case "delivered":
        return PERMISSIONS.ORDER.DELIVERED as string;
      case "completed":
        return PERMISSIONS.ORDER.COMPLETED as string;
      case "returned":
        return PERMISSIONS.ORDER.RETURNED as string;
      case "pending_return":
        return PERMISSIONS.ORDER.PENDING_RETURN as string;
      case "cod_changed":
        return PERMISSIONS.ORDER.COD_CHANGED as string;
      case "hand_delivery":
        return PERMISSIONS.ORDER.HAND_DELIVERY as string;
      case "damaged":
        return PERMISSIONS.ORDER.DAMAGE as string;
      case "hand_delivery_completed":
        return PERMISSIONS.ORDER.HAND_DELIVERY_COMPLETED as string;
      case "other":
        return PERMISSIONS.ORDER.OTHERS as string;
      default:
        return PERMISSIONS.ORDER.SINGLE_UPDATE_STATUS as string;
    }
  };

  // Registry-driven dropdown: allowed next statuses from the effective map
  // (with permission filtering), labels from resolve() so custom statuses
  // show their configured name.
  const { allowedNext, resolve } = useOrderStatuses();

  const availableStatusOptions = allowedNext(orderData.status)
    .map((slug) => {
      const config = resolve(slug);
      return { value: config.slug, label: config.label };
    })
    .filter((opt) => {
      if (isSuperAdmin) return true;
      const perm = requiredPermissionForStatus(opt.value);
      return permissionsMap[perm] === true;
    });

  // Hold/cancel detail panels follow the acts_as of the chosen status, so a
  // hold-like or cancelled-like custom status collects the same fields.
  const newStatusActsAs = newStatus ? resolve(newStatus).actsAs : undefined;

  const handleStatusUpdate = () => {
    // Validate hold reason if the chosen status acts as hold
    if (newStatusActsAs === "hold" && !holdReason.trim()) {
      toast.error("Hold reason is required when putting order on hold");
      return;
    }

    // Validate cancel reason if the chosen status acts as cancelled
    if (newStatusActsAs === "cancelled" && !selectedCancelReason) {
      toast.error("Cancel reason is required when cancelling order");
      return;
    }

    // Prepare hold data if the chosen status acts as hold/cancelled
    const holdData =
      newStatusActsAs === "hold"
        ? {
            followUpDate: followUpDate?.toISOString(),
            followUpNote,
            holdReason,
          }
        : newStatusActsAs === "cancelled"
        ? {
            cancelReasonId: selectedCancelReason,
            cancelNote,
          }
        : undefined;

    onStatusUpdate(newStatus, holdData);
    setIsEditingStatus(false);

    // Reset hold-specific fields
    setFollowUpDate(undefined);
    setFollowUpNote("");
    setHoldReason("");

    // Reset cancel-specific fields
    setSelectedCancelReason("");
    setCancelNote("");
  };

  const handlePricingUpdate = () => {
    updateOrderSummary(orderData.id, {
      discount: parseFloat(discount) || 0,
      shipping: parseFloat(shippingCharge) || 0,
      courier_charge_to_me: parseFloat(courierCharge) || 0,
    })
      .then((response) => {
        if (response.success) {
          toast.success("Order summary updated successfully.");
        } else {
          toast.error(response.message);
        }
      })
      .catch((error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to update order summary."
        );
      })
      .finally(() => {
        router.refresh();
        setIsEditingPricing(false);
      });
  };

  const handleSendToPathao = async () => {
    if (pathaoAccounts.length > 0 && !selectedPathaoAccountId) {
      toast.error("Please select a Pathao account");
      return;
    }

    setIsSendingToPathao(true);
    try {
      const result = await sendToPathao(orderData.id, {
        account_id: selectedPathaoAccountId || undefined,
        note: courierNote || undefined,
        alternative_phone: orderData.customer.alternativePhone || undefined,
        courier_note_text: courierNoteToSave,
      });
      if (result.success) {
        toast.success(result.message || "Order sent to Pathao successfully.");
      } else {
        toast.error(result.message);
      }
    } finally {
      router.refresh();
      setIsSendingToPathao(false);
    }
  };

  const handleSendToSteadfast = async () => {
    // Validate account selection if multiple accounts exist
    if (steadfastAccounts.length > 0 && !selectedAccountId) {
      toast.error("Please select a Steadfast account");
      return;
    }

    setIsSendingToSteadfast(true);
    try {
      const response = await sendToSteadFast(orderData.id, {
        invoice: orderData.invoiceId,
        recipient_name: orderData.customer.name,
        recipient_phone: orderData.customer.phone,
        alternative_phone: orderData.customer.alternativePhone
          ? orderData.customer.alternativePhone
          : "",
        recipient_email: orderData.customer.email
          ? orderData.customer.email
          : "",
        recipient_address: orderData.shippingAddress.address,
        cod_amount:
          orderData.pricing.dueAmount > 0 ? orderData.pricing.dueAmount : 0,
        note: courierNote || undefined,
        item_description: orderData.products
          .map((item) => `${item.name} (${item.quantity}x)`)
          .join(", "),
        total_lot: orderData.products.length,
        delivery_type: 0,
        account_id: selectedAccountId || undefined,
        courier_note_text: courierNoteToSave,
      });
      if (response && response.data) {
        toast.success(
          response.data.message || "Order sent to Steadfast successfully."
        );
      }
    } catch (error) {
      console.error("Error sending to Steadfast:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Error sending order to Steadfast. Please try again."
      );
    } finally {
      router.refresh();
      setIsSendingToSteadfast(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Order Summary */}
      <Card className="gap-2">
        <CardHeader className="">
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Order Summary
          </CardTitle>
          <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.EDIT}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditingPricing(!isEditingPricing)}
              className="ml-auto"
            >
              {isEditingPricing ? <XIcon /> : <EditIcon />}
            </Button>
          </StrictUserPermissionsWrapper>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Invoice ID:</span>
              <span className="font-medium">{orderData.invoiceId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Order Source:</span>
              <span className="font-medium">{orderData.source}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Courier:</span>
              <span className="font-medium">{orderData.courier || "N/A"}</span>
            </div>
          </div>

          <Separator />

          {/* Pricing Details */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal:</span>
              <span>{formatCurrency(orderData.pricing.subtotal)}</span>
            </div>

            {/* Editable Discount - Only show if discount > 0 */}
            {(isEditingPricing ||
              (orderData.pricing.discount != null &&
                orderData.pricing.discount > 0)) && (
              <div className="flex justify-between items-center text-sm">
                <span>Discount:</span>
                {isEditingPricing ? (
                  <Input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-20 h-8 text-right text-sm"
                    step="0.01"
                    min="0"
                  />
                ) : (
                  <span className="text-red-600">
                    -{formatCurrency(orderData.pricing.discount)}
                  </span>
                )}
              </div>
            )}

            {/* Coupon Discount - Only show if coupon was applied */}
            {orderData.pricing.couponDiscount != null &&
              orderData.pricing.couponDiscount > 0 && (
                <div className="flex justify-between items-center text-sm">
                  <span className="flex items-center gap-1">
                    <span>🎁</span>
                    <span>Coupon Discount:</span>
                  </span>
                  <span className="text-green-600 font-medium">
                    -{formatCurrency(orderData.pricing.couponDiscount)}
                  </span>
                </div>
              )}

            {/* Editable Shipping Charge */}
            <div className="flex justify-between items-center text-sm">
              <span>Shipping:</span>
              {isEditingPricing ? (
                <Input
                  type="number"
                  value={shippingCharge}
                  onChange={(e) => setShippingCharge(e.target.value)}
                  className="w-20 h-8 text-right text-sm"
                  step="0.01"
                  min="0"
                />
              ) : (
                <span>{formatCurrency(orderData.pricing.shippingCharge)}</span>
              )}
            </div>

            {/* Editable Courier Charge */}
            <div className="flex justify-between items-center text-sm">
              <span>Courier Charge to Me:</span>
              {isEditingPricing ? (
                <Input
                  type="number"
                  value={courierCharge}
                  onChange={(e) => setCourierCharge(e.target.value)}
                  className="w-20 h-8 text-right text-sm"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                />
              ) : (
                <span>{formatCurrency(parseFloat(courierCharge) || 0)}</span>
              )}
            </div>

            {/* Save/Cancel buttons when editing */}
            {isEditingPricing && (
              <div className="flex gap-2 mt-3 justify-end">
                <Button size="sm" onClick={handlePricingUpdate}>
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingPricing(false)}
                >
                  Cancel
                </Button>
              </div>
            )}

            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Grand Total:</span>
              <span>
                {formatCurrency(
                  isEditingPricing
                    ? orderData.pricing.subtotal -
                        (parseFloat(discount) || 0) -
                        (orderData.pricing.couponDiscount || 0) +
                        (parseFloat(shippingCharge) || 0) +
                        (parseFloat(courierCharge) || 0)
                    : orderData.pricing.subtotal -
                        (orderData.pricing.discount || 0) -
                        (orderData.pricing.couponDiscount || 0) +
                        orderData.pricing.shippingCharge +
                        (parseFloat(courierCharge) || 0)
                )}
              </span>
            </div>
            <div className="flex justify-between text-sm text-green-600">
              <span>Paid Amount:</span>
              <span>{formatCurrency(orderData.pricing.paidAmount)}</span>
            </div>
            <div className="flex justify-between text-sm text-red-600">
              <span>Due Amount:</span>
              <span>
                {/* Stored due_amount is the source of truth (same value the
                    orders table shows); only preview a recalculation while
                    the pricing is being edited. */}
                {formatCurrency(
                  isEditingPricing
                    ? Math.max(
                        0,
                        orderData.pricing.subtotal -
                          (parseFloat(discount) || 0) -
                          (orderData.pricing.couponDiscount || 0) +
                          (parseFloat(shippingCharge) || 0) +
                          (parseFloat(courierCharge) || 0) -
                          orderData.pricing.paidAmount
                      )
                    : orderData.pricing.dueAmount
                )}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Order Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Current Status:</span>
            <div className="flex items-center gap-2">
              <Badge className={getStatusColor(orderData.status)}>
                {resolve(orderData.status).label}
              </Badge>
              <CrossSellBadge
                hasAdditionalProducts={(orderData as any).has_additional_products}
                saleType={(orderData as any).sale_type}
                additionalProductsAmount={(orderData as any).additional_products_amount}
              />
            </div>
          </div>

          {isEditingStatus ? (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="status">New Status</Label>
                <Select
                  value={newStatus}
                  onValueChange={setNewStatus}
                  disabled={orderData.status.toLowerCase() === "completed"}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                    {availableStatusOptions.length === 0 && (
                      <SelectItem value={orderData.status}>
                        {orderData.status}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Hold-specific fields - only show when "hold" status is selected */}
              {newStatusActsAs === "hold" && (
                <div className="space-y-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <h4 className="text-sm font-medium text-amber-800">
                    Hold Order Details
                  </h4>

                  <div className="space-y-2">
                    <Label htmlFor="holdReason">Hold Reason</Label>
                    <Textarea
                      id="holdReason"
                      value={holdReason}
                      onChange={(e) => setHoldReason(e.target.value)}
                      placeholder="Reason for putting order on hold..."
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="followUpDate">
                      Follow-up Date (Optional)
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !followUpDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {followUpDate
                            ? format(followUpDate, "PPP")
                            : "Select follow-up date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={followUpDate}
                          onSelect={setFollowUpDate}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="followUpNote">
                      Follow-up Note (Optional)
                    </Label>
                    <Textarea
                      id="followUpNote"
                      value={followUpNote}
                      onChange={(e) => setFollowUpNote(e.target.value)}
                      placeholder="Additional notes for follow-up..."
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Cancel-specific fields - only show when "cancelled" status is selected */}
              {newStatusActsAs === "cancelled" && (
                <div className="space-y-3 p-3 bg-red-50 rounded-lg border border-red-200">
                  <h4 className="text-sm font-medium text-red-800">
                    Cancel Order Details
                  </h4>

                  <div className="space-y-2">
                    <Label htmlFor="cancelReason">Cancel Reason *</Label>
                    <Select
                      value={selectedCancelReason}
                      onValueChange={setSelectedCancelReason}
                    >
                      <SelectTrigger id="cancelReason">
                        <SelectValue placeholder="Select cancel reason" />
                      </SelectTrigger>
                      <SelectContent>
                        {cancelReasons.map((reason) => (
                          <SelectItem
                            key={reason._id || reason.name}
                            value={reason._id || ""}
                          >
                            {reason.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cancelNote">Cancel Note (Optional)</Label>
                    <Textarea
                      id="cancelNote"
                      value={cancelNote}
                      onChange={(e) => setCancelNote(e.target.value)}
                      placeholder="Additional notes about cancellation..."
                      rows={2}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleStatusUpdate}
                  size="sm"
                  className="flex-1"
                  disabled={
                    availableStatusOptions.length === 0 ||
                    (newStatusActsAs === "hold" && !holdReason.trim()) ||
                    (newStatusActsAs === "cancelled" && !selectedCancelReason)
                  }
                >
                  <Save className="h-4 w-4 mr-2" />
                  Update
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsEditingStatus(false)}
                  size="sm"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.SINGLE_UPDATE_STATUS}
            >
              <Button
                variant="outline"
                onClick={() => setIsEditingStatus(true)}
                className="w-full"
                disabled={availableStatusOptions.length === 0}
              >
                <Edit3 className="h-4 w-4 mr-2" />
                {availableStatusOptions.length === 0
                  ? "Status Locked (No Updates Allowed)"
                  : "Update Status"}
              </Button>
            </StrictUserPermissionsWrapper>
          )}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="h-4 w-4 flex-shrink-0" />{" "}
            <p>
              NB: If an order is Completed, the due amount will be marked as
              paid.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="h-4 w-4 flex-shrink-0" />{" "}
            <p className="text-wrap">
              NB: If an order is Pending Return, the products will not be
              immediately restocked; instead, they will wait for the return
              process.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="h-4 w-4 flex-shrink-0" />{" "}
            <p>
              NB: If an order is Returned, all products will be returned and
              added back to the stock.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Courier Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Courier Info
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Courier:</span>
              <span className="font-medium">{orderData.courier || "N/A"}</span>
            </div>

            {orderData.courier_status && (
              <div className="flex justify-between text-sm">
                <span>Courier Status:</span>
                <Badge className="text-xs" variant="outline">
                  {orderData.courier_status}
                </Badge>
              </div>
            )}

            {orderData.steadfast_consignment_id && (
              <div className="flex justify-between text-sm">
                <span>Consignment ID:</span>
                <span className="font-medium font-mono text-xs">
                  {orderData.steadfast_consignment_id}
                </span>
              </div>
            )}

            {orderData.steadfast_tracking_code && (
              <div className="flex justify-between text-sm">
                <span>Tracking Code:</span>
                <a
                  href={steadfastTrackingUrl(orderData as any) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium font-mono text-xs text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                  title="Click to track on Steadfast website"
                >
                  {orderData.steadfast_tracking_code}
                </a>
              </div>
            )}

            {orderData.pathao_consignment_id && (
              <div className="flex justify-between text-sm">
                <span>Pathao Consignment:</span>
                <span className="font-medium font-mono text-xs">
                  {orderData.pathao_consignment_id}
                </span>
              </div>
            )}

            {typeof orderData.pathao_delivery_fee === "number" && (
              <div className="flex justify-between text-sm">
                <span>Pathao Delivery Fee:</span>
                <span className="text-xs">
                  {formatCurrency(orderData.pathao_delivery_fee)}
                </span>
              </div>
            )}

            {orderData.courier_submitted_at && (
              <div className="flex justify-between text-sm">
                <span>Submitted At:</span>
                <span className="text-xs text-gray-600">
                  {formatDate(orderData.courier_submitted_at)}
                </span>
              </div>
            )}
          </div>

          {/* Unlink from courier — only while the order is still in courier */}
          {resolve(orderData.status).actsAs === "in_courier" && (
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION}
            >
              <div className="pt-3 border-t">
                <Button
                  onClick={() => setIsUnlinkDialogOpen(true)}
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                >
                  <Unlink className="h-4 w-4 mr-2" />
                  Unlink from Courier
                </Button>
              </div>
            </StrictUserPermissionsWrapper>
          )}

          {/* Show Send to Steadfast section only for confirmed orders */}
          {["confirmed"].includes(orderData.status.toLowerCase()) && (
            <div className="space-y-3 pt-3 border-t">
              {/* Account Selection - Show if there are multiple accounts */}
              {steadfastAccounts.length > 1 && (
                <div className="space-y-2">
                  <Label htmlFor="steadfast-account">
                    Select Steadfast Account
                  </Label>
                  <Select
                    value={selectedAccountId}
                    onValueChange={setSelectedAccountId}
                    disabled={isSendingToSteadfast || isLoadingAccounts}
                  >
                    <SelectTrigger id="steadfast-account" className="w-full">
                      {isLoadingAccounts ? (
                        <SelectValue placeholder="Loading accounts..." />
                      ) : (
                        <SelectValue placeholder="Select an account" />
                      )}
                    </SelectTrigger>
                    <SelectContent className="w-full">
                      {steadfastAccounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.account_name}
                          {account.account_label && (
                            <span className="ml-2 text-muted-foreground">
                              ({account.account_label})
                            </span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Single account indicator */}
              {steadfastAccounts.length === 1 && (
                <div className="flex items-center gap-2 text-sm text-gray-600 bg-muted/50 p-2 rounded">
                  <Truck className="h-4 w-4" />
                  <span>
                    Using account:{" "}
                    <strong>{steadfastAccounts[0].account_name}</strong>
                    {steadfastAccounts[0].account_label && (
                      <span className="text-muted-foreground">
                        ({steadfastAccounts[0].account_label})
                      </span>
                    )}
                  </span>
                </div>
              )}

              {/* No accounts warning */}
              {steadfastAccounts.length === 0 && !isLoadingAccounts && (
                <div className="text-sm text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                  ⚠️ No active Steadfast accounts found. Please add accounts in
                  Delivery Partners settings.
                </div>
              )}

              <Button
                onClick={handleSendToSteadfast}
                className="w-full"
                variant="default"
                disabled={
                  isSendingToSteadfast ||
                  isLoadingAccounts ||
                  steadfastAccounts.length === 0
                }
              >
                <Truck className="h-4 w-4 mr-2" />
                {isSendingToSteadfast ? "Sending..." : "Send to Steadfast"}
              </Button>
            </div>
          )}

          {/* Send to Pathao: only for confirmed orders when Pathao is set up */}
          {["confirmed"].includes(orderData.status.toLowerCase()) &&
            pathaoAccounts.length > 0 && (
              <div className="space-y-3 pt-3 border-t">
                {pathaoAccounts.length > 1 ? (
                  <div className="space-y-2">
                    <Label htmlFor="pathao-account">Select Pathao Account</Label>
                    <Select
                      value={selectedPathaoAccountId}
                      onValueChange={setSelectedPathaoAccountId}
                      disabled={isSendingToPathao}
                    >
                      <SelectTrigger id="pathao-account" className="w-full">
                        <SelectValue placeholder="Select an account" />
                      </SelectTrigger>
                      <SelectContent className="w-full">
                        {pathaoAccounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.account_name}
                            {account.account_label && (
                              <span className="ml-2 text-muted-foreground">
                                ({account.account_label})
                              </span>
                            )}
                            {account.sandbox && (
                              <span className="ml-2 text-amber-600">
                                (sandbox)
                              </span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-gray-600 bg-muted/50 p-2 rounded">
                    <Truck className="h-4 w-4" />
                    <span>
                      Pathao account:{" "}
                      <strong>{pathaoAccounts[0].account_name}</strong>
                      {pathaoAccounts[0].sandbox && (
                        <span className="ml-1 text-amber-600">(sandbox)</span>
                      )}
                    </span>
                  </div>
                )}

                <Button
                  onClick={handleSendToPathao}
                  className="w-full"
                  variant="outline"
                  disabled={isSendingToPathao || isSendingToSteadfast}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  {isSendingToPathao ? "Sending..." : "Send to Pathao"}
                </Button>
              </div>
            )}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="h-4 w-4 flex-shrink-0" />{" "}
            <p>NB: Only confirmed orders can be sent to a courier.</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="h-4 w-4 flex-shrink-0" />
            <p>
              NB: If an order is Submitted to Courier, once the courier status
              changes to Delivered, the order will be automatically marked as
              Completed. For this to happen, the order must be in the In Courier
              state.
            </p>
          </div>
        </CardContent>
      </Card>

      <UnlinkCourierDialog
        isOpen={isUnlinkDialogOpen}
        onClose={() => setIsUnlinkDialogOpen(false)}
        orders={[
          {
            _id: orderData.id,
            invoice_id: orderData.invoiceId,
            order_status: orderData.status,
          },
        ]}
        onUnlinked={() => router.refresh()}
      />
    </div>
  );
}
