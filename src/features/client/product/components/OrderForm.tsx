"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import Image from "next/image";
import {
  ProductCampaign,
  ProductCampaignProduct,
} from "@/lib/api/product-campaigns";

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
  campaign?: ProductCampaign | null;
  selectedCampaignProduct?: ProductCampaignProduct | null;
}

export function OrderForm({
  enhancedName,
  currentPrice,
  quantity,
  totalPrice,
  orderForm,
  onOrderFormChange,
  onPlaceOrder,
  campaign,
  selectedCampaignProduct,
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
    <div id="order-form-section" className="max-w-7xl mx-auto">
      <Card className="shadow-none border border-gray-300 bg-amber-50">
        <CardHeader className="pb-6">
          <CardTitle className="text-3xl font-bold text-center text-gray-900">
            Place Your Order
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Customer Information */}
            <div className="space-y-8">
              <div className="border-b border-gray-200 pb-4">
                <h3 className="text-xl font-semibold flex items-center gap-3 text-gray-900">
                  <User className="w-6 h-6 text-primary" />
                  Customer Information
                </h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <Label
                    htmlFor="userName"
                    className="flex items-center gap-2 text-sm font-medium text-gray-700"
                  >
                    <CircleUserRound className="w-4 h-4 text-gray-500" />
                    Full Name *
                  </Label>
                  <Input
                    id="userName"
                    placeholder="Enter your full name"
                    value={orderForm.userName}
                    onChange={(e) =>
                      onOrderFormChange("userName", e.target.value)
                    }
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="phoneNumber"
                    className="flex items-center gap-2 text-sm font-medium text-gray-700"
                  >
                    <Phone className="w-4 h-4 text-gray-500" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phoneNumber"
                    placeholder="Enter your phone number"
                    value={orderForm.phoneNumber}
                    onChange={(e) =>
                      onOrderFormChange("phoneNumber", e.target.value)
                    }
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="address"
                    className="flex items-center gap-2 text-sm font-medium text-gray-700"
                  >
                    <MapPinHouse className="w-4 h-4 text-gray-500" />
                    Address *
                  </Label>
                  <Textarea
                    id="address"
                    placeholder="Enter your full address"
                    value={orderForm.address}
                    onChange={(e) =>
                      onOrderFormChange("address", e.target.value)
                    }
                    className="min-h-[100px] resize-none"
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

              <div className="space-y-6">
                <div className="border-b border-gray-200 pb-3">
                  <h4 className="text-lg font-semibold flex items-center gap-3 text-gray-900">
                    <Rocket className="w-5 h-5 text-primary" />
                    Delivery Options
                  </h4>
                </div>
                <div className="space-y-4">
                  {loadingCharges && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">
                        Loading delivery options...
                      </span>
                    </div>
                  )}
                  {error && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <span className="text-sm text-red-600">{error}</span>
                    </div>
                  )}
                  {deliveryOptions.length > 0 && (
                    <RadioGroup
                      value={orderForm.courierOption}
                      onValueChange={(value) =>
                        onOrderFormChange("courierOption", value)
                      }
                      className="space-y-3 grid grid-cols-1 md:grid-cols-2 "
                    >
                      {deliveryOptions.map((opt) => (
                        <div
                          key={opt._id}
                          className="flex col-span-1 h-full cursor-pointer items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <RadioGroupItem
                            value={opt.location}
                            id={`delivery-${opt._id}`}
                          />
                          <Label
                            htmlFor={`delivery-${opt._id}`}
                            className="flex-1 cursor-pointer text-sm font-medium"
                          >
                            {opt.location === "inside_dhaka"
                              ? "Inside Dhaka"
                              : "Outside Dhaka"}{" "}
                            <span className="text-primary font-semibold">
                              (৳{opt.amount})
                            </span>
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                  {deliveryOptions.length === 0 &&
                    !loadingCharges &&
                    !error && (
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <span className="text-sm text-gray-600">
                          No delivery options available
                        </span>
                      </div>
                    )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="border-b border-gray-200 pb-3">
                  <h4 className="text-lg font-semibold flex items-center gap-3 text-gray-900">
                    <HandCoins className="w-5 h-5 text-primary" />
                    Payment Method
                  </h4>
                </div>
                <div className="space-y-4">
                  {loadingGateways && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">
                        Loading payment methods...
                      </span>
                    </div>
                  )}
                  {gatewayError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <span className="text-sm text-red-600">
                        {gatewayError}
                      </span>
                    </div>
                  )}
                  {gateways.length > 0 && (
                    <RadioGroup
                      value={orderForm.paymentMethod}
                      onValueChange={(value) =>
                        onOrderFormChange("paymentMethod", value)
                      }
                      className="space-y-3"
                    >
                      {gateways.map((g) => (
                        <div
                          key={g.type}
                          className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <RadioGroupItem
                            value={g.type}
                            id={`payment-${g.type}`}
                          />
                          <Label
                            htmlFor={`payment-${g.type}`}
                            className="flex-1 cursor-pointer"
                          >
                            <span className="flex items-center gap-2 text-sm font-medium">
                              {g.type === "cod" && (
                                <Image
                                  src="/cod.png"
                                  alt="COD"
                                  width={50}
                                  height={50}
                                />
                              )}
                              {g.type === "bkash" && (
                                <Image
                                  src="/bkash.png"
                                  alt="Bkash"
                                  width={50}
                                  height={50}
                                />
                              )}
                              {g.type === "sslcommerz" && (
                                <Image
                                  src="/sslcommerz.png"
                                  alt="SSLCommerz"
                                  width={50}
                                  height={50}
                                />
                              )}
                              {g.title}
                            </span>
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                  {gateways.length === 0 &&
                    !loadingGateways &&
                    !gatewayError && (
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <span className="text-sm text-gray-600">
                          No payment methods available
                        </span>
                      </div>
                    )}

                  {/* bKash Payment Instructions */}
                  {selectedGateway?.type === "bkash" && (
                    <div className="bg-pink-50 border border-pink-200 rounded-lg p-4 mt-4">
                      <div className="flex items-start gap-3">
                        <Image
                          src="/bkash.png"
                          alt="bKash"
                          width={40}
                          height={40}
                          className="mt-1"
                        />
                        <div className="space-y-2">
                          <h4 className="font-semibold text-pink-800">
                            bKash Payment
                          </h4>
                          <p className="text-sm text-pink-700">
                            You will be redirected to bKash payment gateway to
                            complete your payment securely.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SSLCommerz Payment Instructions */}
                  {selectedGateway?.type === "sslcommerz" && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                      <div className="flex items-start gap-3">
                        <Image
                          src="/sslcommerz.png"
                          alt="SSLCommerz"
                          width={40}
                          height={40}
                          className="mt-1"
                        />
                        <div className="space-y-2">
                          <h4 className="font-semibold text-blue-800">
                            SSLCommerz Payment
                          </h4>
                          <p className="text-sm text-blue-700">
                            You will be redirected to SSLCommerz payment gateway
                            where you can pay using various methods including
                            cards, mobile banking, and internet banking.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* COD Payment Instructions */}
                  {selectedGateway?.type === "cod" && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
                      <div className="flex items-start gap-3">
                        <Image
                          src="/cod.png"
                          alt="Cash on Delivery"
                          width={40}
                          height={40}
                          className="mt-1"
                        />
                        <div className="space-y-2">
                          <h4 className="font-semibold text-green-800">
                            Cash on Delivery
                          </h4>
                          <p className="text-sm text-green-700">
                            Pay cash when your order is delivered to your
                            doorstep. No advance payment required.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="space-y-8">
              <div className="border-b border-gray-200 pb-4">
                <h3 className="text-xl font-semibold text-gray-900">
                  Order Summary
                </h3>
              </div>

              {/* Campaign Info */}
              {campaign && selectedCampaignProduct && (
                <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-200">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="bg-indigo-600 text-white text-xs font-medium text-center px-2 py-1 rounded-md">
                      Campaign Order
                    </span>
                    <span className="text-sm text-indigo-700 font-medium">
                      {campaign.title}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Campaign Product:</span>
                      <span className="font-medium text-gray-900 text-right max-w-[200px]">
                        {selectedCampaignProduct.product.title}
                      </span>
                    </div>
                    {selectedCampaignProduct.variant_price.special && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Campaign Price:</span>
                        <div className="text-right">
                          <span className="font-medium text-green-600">
                            ৳{selectedCampaignProduct.variant_price.special}
                          </span>
                          <span className="text-xs text-gray-500 line-through ml-2">
                            ৳{selectedCampaignProduct.variant_price.regular}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <Card className="border-2 border-gray-100">
                <CardContent className="p-6 space-y-5">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">Product:</span>
                    <span className="font-medium text-gray-900 text-right max-w-[200px]">
                      {enhancedName}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">Price:</span>
                    <span className="font-medium text-gray-900">
                      {formatPrice(currentPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">Quantity:</span>
                    <span className="font-medium text-gray-900">
                      {quantity}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">Subtotal:</span>
                    <span className="font-medium text-gray-900">
                      {formatPrice(totalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">Delivery Fee:</span>
                    <span className="font-medium text-gray-900">
                      {orderForm.courierOption
                        ? `৳${selectedDeliveryAmount}`
                        : "Select delivery option"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">
                      Payment Method:
                    </span>
                    <span className="font-medium text-gray-900 text-right max-w-[150px]">
                      {orderForm.paymentMethod
                        ? gateways.find(
                            (g) => g.type === orderForm.paymentMethod
                          )?.title || orderForm.paymentMethod
                        : "Select payment method"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">Payable Now:</span>
                    <span className="font-medium text-gray-900">
                      {orderForm.courierOption && orderForm.paymentMethod
                        ? formatPrice(payableNow)
                        : "Select delivery & payment"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-gray-600">
                      Due at Delivery:
                    </span>
                    <span className="font-medium text-gray-900">
                      {orderForm.courierOption && orderForm.paymentMethod
                        ? formatPrice(dueOnDelivery)
                        : "Select delivery & payment"}
                    </span>
                  </div>
                  <Separator className="my-4" />
                  <div className="flex justify-between items-center py-3 bg-gray-50 -mx-6 px-6 rounded-lg">
                    <span className="text-lg font-bold text-gray-900">
                      Total:
                    </span>
                    <span className="text-lg font-bold text-primary">
                      {orderForm.courierOption
                        ? `${formatPrice(totalWithDelivery)}`
                        : "Select delivery option"}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="terms"
                    checked={orderForm.agreeToTerms}
                    onCheckedChange={(checked) =>
                      onOrderFormChange("agreeToTerms", checked as boolean)
                    }
                    className="mt-1"
                  />
                  <Label
                    htmlFor="terms"
                    className="text-sm leading-relaxed text-gray-700 cursor-pointer"
                  >
                    I agree to the{" "}
                    <a
                      href="/terms"
                      className="text-primary hover:underline font-medium"
                    >
                      Terms and Conditions
                    </a>{" "}
                    and{" "}
                    <a
                      href="/privacy"
                      className="text-primary hover:underline font-medium"
                    >
                      Privacy Policy
                    </a>
                  </Label>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full h-12 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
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
