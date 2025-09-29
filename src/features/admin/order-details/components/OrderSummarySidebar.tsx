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
import { Textarea } from "@/components/ui/textarea";
import {
  Receipt,
  CreditCard,
  Truck,
  Package,
  Edit3,
  Save,
  X,
  Edit,
  EditIcon,
  XIcon,
} from "lucide-react";
import type { OrderDetailsData } from "../types/order-details";
import { ORDER_STATUSES } from "../../orders/constants/order-constants";
import { OrderUpdateService } from "../services/orderUpdateService";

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
  orderData: OrderDetailsData;
  onStatusUpdate: (status: string, note: string) => void;
  onPaymentAdd: (payment: {
    amount: number;
    method: string;
    note?: string;
  }) => void;
  onPricingUpdate?: (updates: {
    discount?: number;
    shippingCharge?: number;
    courierCharge?: number;
  }) => void;
}

export function OrderSummarySidebar({
  orderData,
  onStatusUpdate,
  onPaymentAdd,
  onPricingUpdate,
}: OrderSummarySidebarProps) {
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<string>(orderData.status);
  const [statusNote, setStatusNote] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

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

  console.log("Order Data:", orderData);
  const formatCurrency = (amount: number) => {
    return `৳${amount.toFixed(2)}`;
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

  const handleStatusUpdate = () => {
    onStatusUpdate(newStatus, statusNote);
    setIsEditingStatus(false);
    setStatusNote("");
  };

  const handlePaymentAdd = () => {
    if (!paymentAmount || !paymentMethod) return;

    onPaymentAdd({
      amount: parseFloat(paymentAmount),
      method: paymentMethod,
      note: paymentNote || undefined,
    });

    setPaymentAmount("");
    setPaymentMethod("");
    setPaymentNote("");
  };

  const handlePricingUpdate = () => {
    if (onPricingUpdate) {
      onPricingUpdate({
        discount: parseFloat(discount) || 0,
        shippingCharge: parseFloat(shippingCharge) || 0,
        courierCharge: parseFloat(courierCharge) || 0,
      });
    }
    setIsEditingPricing(false);
  };

  const handleSendToSteadfast = async () => {
    setIsSendingToSteadfast(true);

    try {
      const response = await fetch(`/api/admin/courier/steadfast/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId: orderData.id,
          invoiceId: orderData.invoiceId,
        }),
      });

      const result = await response.json();

      if (response.ok && result.status) {
        // Success feedback
        alert("Order successfully sent to Steadfast!");
        console.log("Steadfast response:", result);
      } else {
        // Error feedback
        alert(result.message || "Failed to send order to Steadfast");
        console.error("Steadfast error:", result);
      }
    } catch (error) {
      console.error("Error sending to Steadfast:", error);
      alert("Error sending order to Steadfast. Please try again.");
    } finally {
      setIsSendingToSteadfast(false);
    }
  };

  const paymentMethods = [
    { value: "cash", label: "Cash" },
    { value: "bkash", label: "bKash" },
    { value: "nagad", label: "Nagad" },
    { value: "rocket", label: "Rocket" },
    { value: "bank", label: "Bank Transfer" },
    { value: "card", label: "Card Payment" },
  ];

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
              <span className="font-medium">
                {orderData.courier?.name || "N/A"}
              </span>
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

              <div className="space-y-2">
                <Label htmlFor="statusNote">Note (Optional)</Label>
                <Textarea
                  id="statusNote"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Add a note about this status change..."
                  rows={3}
                />
              </div>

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
        </CardContent>
      </Card>

      {/* Add Payment */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Add Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="paymentAmount">Amount</Label>
            <Input
              id="paymentAmount"
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="0.00"
              step="0.01"
            />
          </div>

          <div>
            <Label htmlFor="paymentMethod">Payment Method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="paymentNote">Note (Optional)</Label>
            <Textarea
              id="paymentNote"
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              placeholder="Payment note..."
              rows={2}
            />
          </div>

          <Button
            onClick={handlePaymentAdd}
            className="w-full"
            disabled={!paymentAmount || !paymentMethod}
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Add Payment
          </Button>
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
              <span className="font-medium">
                {orderData.courier?.name || "N/A"}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Charged to Customer:</span>
              <span className="font-medium">
                {orderData.courier?.chargedToCustomer ? "Yes" : "No"}
              </span>
            </div>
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
        </CardContent>
      </Card>
    </div>
  );
}
