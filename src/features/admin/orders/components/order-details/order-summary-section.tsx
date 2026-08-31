"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { OrderDetails } from "../../types/order_details";
import { PaymentModal } from "./modal/payment-modal";
import { CrossSellBadge } from "@/components/Shared/CrossSellBadge";

interface OrderSummarySectionProps {
  orderDetails: OrderDetails;
  onUpdate: (field: string, value: any) => void;
}

export function OrderSummarySection({
  orderDetails,
  onUpdate,
}: OrderSummarySectionProps) {
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Order Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Order Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="text-sm font-medium text-gray-600">
                Invoice ID
              </label>
              <div className="font-mono font-medium">
                {orderDetails.invoiceId}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">
                Created Date
              </label>
              <div className="text-sm">
                {formatDate(orderDetails.createdAt)}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">
                Last Update
              </label>
              <div className="text-sm">
                {formatDate(orderDetails.updatedAt)}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">
                Assigned To
              </label>
              <div className="text-sm font-medium">
                {orderDetails.assignedTo}
              </div>
            </div>
          </div>

          {/* Cross-Sell Badge */}
          <div>
            <CrossSellBadge
              hasAdditionalProducts={orderDetails.has_additional_products}
              saleType={orderDetails.sale_type}
              additionalProductsAmount={orderDetails.additional_products_amount}
            />
          </div>

          {/* Reference No */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Reference No
            </label>
            <Input
              value={orderDetails.referenceNo}
              onChange={(e) => onUpdate("referenceNo", e.target.value)}
              placeholder="Enter reference number"
            />
          </div>

          {/* Financial Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Sub Total
                </label>
                <div className="p-2 bg-gray-50 rounded-md font-medium">
                  ৳{orderDetails.orderSummary.subTotal}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Discount Amount
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={orderDetails.orderSummary.discountAmount}
                    onChange={(e) =>
                      onUpdate(
                        "discountAmount",
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="flex-1"
                  />
                  <Select
                    value={orderDetails.orderSummary.discountType}
                    onValueChange={(value: "tk" | "percent") =>
                      onUpdate("discountType", value)
                    }
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tk">৳</SelectItem>
                      <SelectItem value="percent">%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  After Discount
                </label>
                <div className="p-2 bg-gray-50 rounded-md font-medium">
                  ৳{orderDetails.orderSummary.afterDiscount}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Shipping Charge
                </label>
                <Input
                  type="number"
                  value={orderDetails.orderSummary.shippingCharge}
                  onChange={(e) =>
                    onUpdate("shippingCharge", parseFloat(e.target.value) || 0)
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Grand Total
                </label>
                <div className="p-2 bg-blue-50 rounded-md font-bold text-blue-600 text-lg">
                  ৳{orderDetails.orderSummary.grandTotal}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Paid Amount
                </label>
                <div className="flex gap-2">
                  <div className="p-2 bg-green-50 rounded-md font-medium text-green-600 flex-1">
                    ৳{orderDetails.orderSummary.paidAmount}
                  </div>
                  <Button
                    onClick={() => setShowPaymentModal(true)}
                    className="px-3"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Due Amount
                </label>
                <div className="p-2 bg-red-50 rounded-md font-medium text-red-600">
                  ৳{orderDetails.orderSummary.dueAmount}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Courier Charged to Me
                </label>
                <Input
                  type="number"
                  value={orderDetails.orderSummary.courierChargedToMe}
                  onChange={(e) =>
                    onUpdate(
                      "courierChargedToMe",
                      parseFloat(e.target.value) || 0
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Coupon Apply
                </label>
                <Input
                  type="number"
                  value={orderDetails.orderSummary.couponApply}
                  onChange={(e) =>
                    onUpdate("couponApply", parseFloat(e.target.value) || 0)
                  }
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Modal */}
      {showPaymentModal && (
        <PaymentModal
          onClose={() => setShowPaymentModal(false)}
          onSave={(data) => {
            // Handle payment save
            console.log("Payment data:", data);
            setShowPaymentModal(false);
          }}
        />
      )}
    </>
  );
}
