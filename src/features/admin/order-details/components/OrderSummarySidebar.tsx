"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
} from "lucide-react";
import type { IOrderDetailsData, IOrderStatus } from "../types/order-details";
import { ORDER_STATUSES } from "../../orders/constants/order-constants";
import { OrderUpdateService } from "../services/orderUpdateService";
import { sendToSteadFast } from "../actions/sendToSteadFast";
import { formatCurrency, formatDate } from "../utils/orderDetailsUtil";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { updateOrderSummary } from "../server/updateOrderSummary";

// Define order status update rules
// Use business logic from OrderUpdateService for status transitions
const getAvailableStatusOptions = (currentStatus: string) => {
  const allowedTransitions =
    OrderUpdateService.getAllowedStatusTransitions(currentStatus);

  return ORDER_STATUSES.filter((status) =>
    allowedTransitions.includes(status.value.toLowerCase())
  );
};

interface OrderSummarySidebarProps {
  orderData: IOrderDetailsData;
  onStatusUpdate: (status: string) => void;
  onPricingUpdate?: (updates: {
    discount?: number;
    shippingCharge?: number;
    courierCharge?: number;
  }) => void;
}

export function OrderSummarySidebar({
  orderData,
  onStatusUpdate,
  onPricingUpdate,
}: OrderSummarySidebarProps) {
  const router = useRouter();
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<string>(orderData.status);
  // const [statusNote, setStatusNote] = useState("");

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

  console.log("Order Data in summary:", orderData);
  //   {
  //     "id": "68d76eb621c1b6e09212e69f",
  //     "invoiceId": "HG-1758949046922",
  //     "status": "confirmed",
  //     "source": "landing page",
  //     "sourceWebsite": "",
  //     "createdAt": "2025-09-27T04:57:26.929Z",
  //     "updatedAt": "2025-10-01T18:50:34.362Z",
  //     "customer": {
  //         "name": "Sajid",
  //         "phone": "+8801826150764",
  //         "email": "info@yopmail.com"
  //     },
  //     "shippingAddress": {
  //         "address": "TEST NEW ORDER",
  //         "district": "Dhaka"
  //     },
  //     "products": [
  //         {
  //             "id": "68d76eb721c1b6e09212e6a1",
  //             "name": "ABC",
  //             "image": "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1757865233/jgckrhqmfmgstwfuwqvh.webp",
  //             "variant": "WBH-0344-BASE",
  //             "unitPrice": 15000,
  //             "quantity": 1,
  //             "discount": 0,
  //             "discountPercentage": 0,
  //             "subtotal": 15000
  //         }
  //     ],
  //     "pricing": {
  //         "subtotal": 16000,
  //         "discount": 0,
  //         "shippingCharge": 100,
  //         "grandTotal": 16100,
  //         "paidAmount": 15300,
  //         "dueAmount": 800
  //     },
  //     "courier": {
  //         "name": "N/A",
  //         "chargedToCustomer": false
  //     },
  //     "courierSuccessRates": [],
  //     "tags": {
  //         "orderTag": "Order Tag1",
  //         "customerTag": "Customer Tag2"
  //     },
  //     "orderNotes": [
  //         {
  //             "id": "68dc02fe460e4de708f094ba",
  //             "content": "test note order",
  //             "createdAt": "2025-09-30T16:19:10.702Z",
  //             "updatedAt": "2025-09-30T16:19:10.702Z",
  //             "addedBy": {
  //                 "_id": "688f838ba4108141b622261d",
  //                 "email": "superadmin_holygift@yopmail.com",
  //                 "name": "Mr. King Russel"
  //             },
  //             "note": "test note order"
  //         }
  //     ],
  //     "packingNotes": [],
  //     "staffNotes": [],
  //     "customerFeedback": [],
  //     "employeeActivity": [],
  //     "statusTracking": []
  // }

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

  const handleStatusUpdate = () => {
    onStatusUpdate(newStatus);
    setIsEditingStatus(false);
    // setStatusNote("");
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

  const handleSendToSteadfast = async () => {
    setIsSendingToSteadfast(true);
    // {
    //   "invoice": "HG-1758957374044",
    //   "recipient_name": "Anik",
    //   "recipient_phone": "01567896550",
    //   "alternative_phone": "01812345678",
    //   "recipient_email": "johndoe@example.com",
    //   "recipient_address": "House #10, Road #5, Dhanmondi, Dhaka",
    //   "cod_amount": 0,
    //   "note": "Leave at reception",
    //   "item_description": "T-shirt (2x), Jeans (1x)",
    //   "total_lot": 1,
    //   "delivery_type": 0
    // }
    try {
      // Simulate API delay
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
        // note: orderData.note,
        item_description: orderData.products
          .map((item) => `${item.name} (${item.quantity}x)`)
          .join(", "),
        total_lot: orderData.products.length,
        delivery_type: 0,
      });
      console.log("Steadfast response:", response);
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
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Order Summary
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditingPricing(!isEditingPricing)}
            className="ml-auto"
          >
            {isEditingPricing ? <XIcon /> : <EditIcon />}
          </Button>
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

            {/* Editable Discount */}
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
                {isEditingPricing
                  ? formatCurrency(
                      orderData.pricing.subtotal -
                        (parseFloat(discount) || 0) +
                        (parseFloat(shippingCharge) || 0) +
                        (parseFloat(courierCharge) || 0)
                    )
                  : formatCurrency(orderData.pricing.grandTotal)}
              </span>
            </div>
            <div className="flex justify-between text-sm text-green-600">
              <span>Paid Amount:</span>
              <span>{formatCurrency(orderData.pricing.paidAmount)}</span>
            </div>
            <div className="flex justify-between text-sm text-red-600">
              <span>Due Amount:</span>
              <span>
                {isEditingPricing
                  ? formatCurrency(
                      orderData.pricing.subtotal -
                        (parseFloat(discount) || 0) +
                        (parseFloat(shippingCharge) || 0) +
                        (parseFloat(courierCharge) || 0) -
                        orderData.pricing.paidAmount
                    )
                  : formatCurrency(orderData.pricing.dueAmount)}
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
            <Badge className={getStatusColor(orderData.status)}>
              {orderData.status.toUpperCase()}
            </Badge>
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
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {getAvailableStatusOptions(orderData.status).map(
                      (option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* <div className="space-y-2">
                <Label htmlFor="statusNote">Note (Optional)</Label>
                <Textarea
                  id="statusNote"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Add a note about this status change..."
                  rows={3}
                />
              </div> */}

              <div className="flex gap-2">
                <Button
                  onClick={handleStatusUpdate}
                  size="sm"
                  className="flex-1"
                  disabled={
                    getAvailableStatusOptions(orderData.status).length === 0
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
            <Button
              variant="outline"
              onClick={() => setIsEditingStatus(true)}
              className="w-full"
              disabled={
                getAvailableStatusOptions(orderData.status).length === 0
              }
            >
              <Edit3 className="h-4 w-4 mr-2" />
              {getAvailableStatusOptions(orderData.status).length === 0
                ? "Status Locked (No Updates Allowed)"
                : "Update Status"}
            </Button>
          )}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="text-sm" />{" "}
            <p>
              NB: If an order is Completed, the due amount will be marked as
              paid.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info className="text-sm" />{" "}
            <p className="text-wrap">
              NB: If an order is Pending Return, the products will not be
              immediately restocked; instead, they will wait for the return
              process.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info />{" "}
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
                <span className="font-medium font-mono text-xs">
                  {orderData.steadfast_tracking_code}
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
          {/* Show Send to Steadfast button only for specific order statuses */}
          {["confirmed", "processing", "failed"].includes(
            orderData.status.toLowerCase()
          ) && (
            <Button
              onClick={handleSendToSteadfast}
              className="w-full"
              variant="default"
              disabled={isSendingToSteadfast}
            >
              <Truck className="h-4 w-4 mr-2" />
              {isSendingToSteadfast ? "Sending..." : "Send to Steadfast"}
            </Button>
          )}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info />{" "}
            <p>
              NB: Only confirm, processing and failed orders can be sent to
              Steadfast.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Info />{" "}
            <p>
              NB: If an order is Submitted to Courier, once the courier status
              changes to Delivered, the order will be automatically marked as
              Completed. For this to happen, the order must be in the In Courier
              state.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
