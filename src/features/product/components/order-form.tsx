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
import { useEffect, useMemo, useState } from "react";

// Helper function for price formatting
const formatPrice = (price: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
  }).format(price);
};

interface DeliveryCharge {
  _id: string;
  location: "inside_dhaka" | "outside_dhaka";
  amount: number;
  refundable: boolean;
  status: "active" | "inactive";
}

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
  orderForm,
  onOrderFormChange,
  onPlaceOrder,
}: OrderFormProps) {
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryCharge[]>([]);
  const [loadingCharges, setLoadingCharges] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gateways, setGateways] = useState<
    {
      title: string;
      description?: string;
      type: "cod" | "bkash" | "sslcommerz";
      charge_option?:
        | "full_payment"
        | "delivery_charge_only"
        | "percentage"
        | "fixed_amount";
      percentage_value?: number;
      fixed_amount?: number;
    }[]
  >([]);
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDeliveryCharges = async () => {
      setLoadingCharges(true);
      setError(null);
      try {
        const res = await fetch("/api/delivery-charge", { cache: "no-store" });
        const json = await res.json();
        if (!json?.success) throw new Error(json?.error?.message || "Failed");
        setDeliveryOptions(json.data || []);
        // If no courier selected yet, default to the first option
        if (!orderForm.courierOption && json.data?.length) {
          onOrderFormChange("courierOption", json.data[0].location);
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load delivery charges");
      } finally {
        setLoadingCharges(false);
      }
    };
    const fetchGateways = async () => {
      setLoadingGateways(true);
      setGatewayError(null);
      try {
        const res = await fetch("/api/gateway", { cache: "no-store" });
        const json = await res.json();
        if (!json?.success) throw new Error(json?.error?.message || "Failed");
        setGateways(json.data || []);
        if (!orderForm.paymentMethod && json.data?.length) {
          onOrderFormChange("paymentMethod", json.data[0].type);
        }
      } catch (e: any) {
        setGatewayError(e?.message || "Failed to load payment methods");
      } finally {
        setLoadingGateways(false);
      }
    };
    fetchDeliveryCharges();
    fetchGateways();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedDeliveryAmount = useMemo(() => {
    const match = deliveryOptions.find(
      (d) => d.location === orderForm.courierOption
    );
    return match ? match.amount : 0;
  }, [deliveryOptions, orderForm.courierOption]);

  const totalWithDelivery = useMemo(() => {
    return totalPrice + selectedDeliveryAmount;
  }, [totalPrice, selectedDeliveryAmount]);

  const selectedGateway = useMemo(() => {
    return gateways.find((g) => g.type === orderForm.paymentMethod);
  }, [gateways, orderForm.paymentMethod]);
  const payableNow = useMemo(() => {
    if (!selectedGateway) return 0;
    const full = totalWithDelivery;
    if (selectedGateway.type === "cod") return 0;
    const opt = selectedGateway.charge_option;
    if (!opt || opt === "full_payment") return full;
    if (opt === "delivery_charge_only") return selectedDeliveryAmount;
    if (opt === "percentage") {
      const p = Math.max(
        0,
        Math.min(100, selectedGateway.percentage_value || 0)
      );
      return Math.round((full * p) / 100);
    }
    if (opt === "fixed_amount") {
      return Math.min(full, Math.max(0, selectedGateway.fixed_amount || 0));
    }
    return full;
  }, [selectedGateway, totalWithDelivery, selectedDeliveryAmount]);

  const dueOnDelivery = useMemo(() => {
    if (!selectedGateway) return 0;
    if (selectedGateway.type === "cod") return totalWithDelivery;
    const due = totalWithDelivery - payableNow;
    return due < 0 ? 0 : due;
  }, [totalWithDelivery, payableNow]);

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

                {/* <div>
                  <Label htmlFor="district" className="flex items-center gap-2">
                    <MapPinHouse className="w-4 h-4" />
                    District *
                  </Label>
                  <Input
                    id="district"
                    placeholder="Enter your district"
                    value={orderForm.district}
                    onChange={(e) =>
                      onOrderFormChange("district", e.target.value)
                    }
                  />
                </div> */}
              </div>

              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Rocket className="w-4 h-4" />
                  Delivery Options
                </h4>
                <div className="space-y-2">
                  {loadingCharges && (
                    <span className="text-sm text-muted-foreground">
                      Loading delivery options...
                    </span>
                  )}
                  {error && (
                    <span className="text-sm text-red-500">{error}</span>
                  )}
                  {deliveryOptions.map((opt) => (
                    <label
                      key={opt._id}
                      className="flex items-center space-x-2"
                    >
                      <input
                        type="radio"
                        name="courier"
                        value={opt.location}
                        checked={orderForm.courierOption === opt.location}
                        onChange={(e) =>
                          onOrderFormChange("courierOption", e.target.value)
                        }
                      />
                      <span>
                        {opt.location === "inside_dhaka"
                          ? "Inside Dhaka"
                          : "Outside Dhaka"}{" "}
                        (৳{opt.amount})
                      </span>
                    </label>
                  ))}
                  {deliveryOptions.length === 0 &&
                    !loadingCharges &&
                    !error && (
                      <span className="text-sm text-muted-foreground">
                        No delivery options available
                      </span>
                    )}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <HandCoins className="w-4 h-4" />
                  Payment Method
                </h4>
                <div className="space-y-2">
                  {loadingGateways && (
                    <span className="text-sm text-muted-foreground">
                      Loading payment methods...
                    </span>
                  )}
                  {gatewayError && (
                    <span className="text-sm text-red-500">{gatewayError}</span>
                  )}
                  {gateways.map((g) => (
                    <label key={g.type} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name="payment"
                        value={g.type}
                        checked={orderForm.paymentMethod === g.type}
                        onChange={(e) =>
                          onOrderFormChange("paymentMethod", e.target.value)
                        }
                      />
                      <span className="flex items-center gap-2">
                        {g.type === "cod" && <Package className="w-4 h-4" />}
                        {g.type === "bkash" && (
                          <Smartphone className="w-4 h-4" />
                        )}
                        {g.type === "sslcommerz" && (
                          <CreditCard className="w-4 h-4" />
                        )}
                        {g.title}
                      </span>
                    </label>
                  ))}
                  {gateways.length === 0 &&
                    !loadingGateways &&
                    !gatewayError && (
                      <span className="text-sm text-muted-foreground">
                        No payment methods available
                      </span>
                    )}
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
                        ? `৳${selectedDeliveryAmount}`
                        : "Select delivery option"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Method:</span>
                    <span className="font-medium">
                      {orderForm.paymentMethod
                        ? gateways.find(
                            (g) => g.type === orderForm.paymentMethod
                          )?.title || orderForm.paymentMethod
                        : "Select payment method"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payable Now:</span>
                    <span className="font-medium">
                      {orderForm.courierOption && orderForm.paymentMethod
                        ? formatPrice(payableNow)
                        : "Select delivery & payment"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Due at Delivery:</span>
                    <span className="font-medium">
                      {orderForm.courierOption && orderForm.paymentMethod
                        ? formatPrice(dueOnDelivery)
                        : "Select delivery & payment"}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total:</span>
                    <span>
                      {orderForm.courierOption
                        ? `৳${formatPrice(totalWithDelivery)}`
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
