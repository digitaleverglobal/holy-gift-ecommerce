"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Phone,
  CircleUserRound,
  MapPinHouse,
  Rocket,
  HandCoins,
  Package,
  Smartphone,
  Landmark,
  CreditCard,
} from "lucide-react";

// Helper function for price formatting
const formatPrice = (price: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price / 100);
};

interface OrderFormProps {
  enhancedName: string;
  currentPrice: number;
  quantity: number;
  totalPrice: number;
  courierFee: number;
  orderForm: {
    userName: string;
    phoneNumber: string;
    address: string;
    courierOption: string;
    paymentMethod: string;
    agreeToTerms: boolean;
  };
  onOrderFormChange: (field: string, value: string | boolean) => void;
  onPlaceOrder: () => void;
}

export function OrderForm({
  enhancedName,
  currentPrice,
  quantity,
  totalPrice,
  courierFee,
  orderForm,
  onOrderFormChange,
  onPlaceOrder,
}: OrderFormProps) {
  return (
    <div id="order-form-section">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">
            Place Your Order
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Customer Information */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <User className="w-5 h-5" />
                Customer Information
              </h3>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="userName" className="flex items-center gap-2">
                    <CircleUserRound className="w-4 h-4" />
                    Full Name *
                  </Label>
                  <Input
                    id="userName"
                    placeholder="Enter your full name"
                    value={orderForm.userName}
                    onChange={(e) =>
                      onOrderFormChange("userName", e.target.value)
                    }
                  />
                </div>

                <div>
                  <Label
                    htmlFor="phoneNumber"
                    className="flex items-center gap-2"
                  >
                    <Phone className="w-4 h-4" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phoneNumber"
                    placeholder="Enter your phone number"
                    value={orderForm.phoneNumber}
                    onChange={(e) =>
                      onOrderFormChange("phoneNumber", e.target.value)
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="address" className="flex items-center gap-2">
                    <MapPinHouse className="w-4 h-4" />
                    Address *
                  </Label>
                  <Textarea
                    id="address"
                    placeholder="Enter your full address"
                    value={orderForm.address}
                    onChange={(e) =>
                      onOrderFormChange("address", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Rocket className="w-4 h-4" />
                  Delivery Options
                </h4>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="courier"
                      value="inside-dhaka"
                      checked={orderForm.courierOption === "inside-dhaka"}
                      onChange={(e) =>
                        onOrderFormChange("courierOption", e.target.value)
                      }
                    />
                    <span>Inside Dhaka (৳60)</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="courier"
                      value="outside-dhaka"
                      checked={orderForm.courierOption === "outside-dhaka"}
                      onChange={(e) =>
                        onOrderFormChange("courierOption", e.target.value)
                      }
                    />
                    <span>Outside Dhaka (৳120)</span>
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <HandCoins className="w-4 h-4" />
                  Payment Method
                </h4>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="payment"
                      value="cash-on-delivery"
                      checked={orderForm.paymentMethod === "cash-on-delivery"}
                      onChange={(e) =>
                        onOrderFormChange("paymentMethod", e.target.value)
                      }
                    />
                    <span className="flex items-center gap-2">
                      <Package className="w-4 h-4" />
                      Cash on Delivery
                    </span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="payment"
                      value="bkash"
                      checked={orderForm.paymentMethod === "bkash"}
                      onChange={(e) =>
                        onOrderFormChange("paymentMethod", e.target.value)
                      }
                    />
                    <span className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4" />
                      bKash
                    </span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="payment"
                      value="bank-transfer"
                      checked={orderForm.paymentMethod === "bank-transfer"}
                      onChange={(e) =>
                        onOrderFormChange("paymentMethod", e.target.value)
                      }
                    />
                    <span className="flex items-center gap-2">
                      <Landmark className="w-4 h-4" />
                      Bank Transfer
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Order Summary</h3>

              <Card>
                <CardContent className="p-4 space-y-4">
                  <div className="flex justify-between">
                    <span>Product:</span>
                    <span className="font-medium">{enhancedName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Price:</span>
                    <span className="font-medium">
                      {formatPrice(currentPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quantity:</span>
                    <span className="font-medium">{quantity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-medium">
                      {formatPrice(totalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee:</span>
                    <span className="font-medium">
                      {orderForm.courierOption
                        ? `৳${courierFee}`
                        : "Select delivery option"}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total:</span>
                    <span>
                      {orderForm.courierOption
                        ? `${formatPrice(totalPrice)} + ৳${courierFee}`
                        : "Select delivery option"}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={orderForm.agreeToTerms}
                  onCheckedChange={(checked) =>
                    onOrderFormChange("agreeToTerms", checked as boolean)
                  }
                />
                <Label htmlFor="terms" className="text-sm leading-relaxed">
                  I agree to the{" "}
                  <a href="/terms" className="text-primary hover:underline">
                    Terms and Conditions
                  </a>{" "}
                  and{" "}
                  <a href="/privacy" className="text-primary hover:underline">
                    Privacy Policy
                  </a>
                </Label>
              </div>

              <Button
                size="lg"
                className="w-full"
                onClick={onPlaceOrder}
                disabled={
                  !orderForm.userName ||
                  !orderForm.phoneNumber ||
                  !orderForm.address ||
                  !orderForm.courierOption ||
                  !orderForm.paymentMethod ||
                  !orderForm.agreeToTerms
                }
              >
                <CreditCard className="w-5 h-5 mr-2" />
                Confirm Order
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
