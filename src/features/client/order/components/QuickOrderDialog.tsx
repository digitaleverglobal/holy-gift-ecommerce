"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Package,
  Truck,
  CreditCard,
  Loader2,
  CheckCircle,
  Gift,
} from "lucide-react";
import { toast } from "sonner";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { getFullUrl } from "@/lib/uploadToCloud";

// Types for the component props
interface CustomerInfo {
  name: string;
  phone: string;
  address: string;
  district?: string;
  thana?: string;
}

interface OfferProduct {
  _id: string;
  title: string;
  slug: string;
  images?: string[];
  regular_price: number;
  special_price?: number;
  // Optional per-product delivery charge overrides (highest-wins vs global)
  delivery_charge_inside_dhaka?: number | null;
  delivery_charge_outside_dhaka?: number | null;
}

// Customer offer from OrderSuccess - matches the structure there
interface CustomerOffer {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value?: number;
  validity?: number;
  source_product_id: string | { $oid: string };
  offer_image?: string;
  products: Array<{
    _id: string;
    title: string;
    slug: string;
    images?: string[];
    regular_price: number;
    special_price?: number;
  }>;
}

interface DeliveryOption {
  _id: string;
  location: "inside_dhaka" | "outside_dhaka";
  amount: number;
  status: string;
}

interface PaymentGateway {
  _id: string;
  type: "cod" | "bkash" | "sslcommerz";
  title: string;
  status: string;
}

interface QuickOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: OfferProduct;
  offer: CustomerOffer;
  customerInfo: CustomerInfo;
  sourceOrderId?: string;
  onOrderSuccess?: (orderId: string) => void;
}

export function QuickOrderDialog({
  open,
  onOpenChange,
  product,
  offer,
  customerInfo,
  sourceOrderId,
  onOrderSuccess,
}: QuickOrderDialogProps) {
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOption[]>([]);
  const [paymentGateways, setPaymentGateways] = useState<PaymentGateway[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<
    "inside_dhaka" | "outside_dhaka" | ""
  >("");
  const [selectedPayment, setSelectedPayment] = useState<
    "cod" | "bkash" | "sslcommerz" | ""
  >("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [loading, setLoading] = useState(true);

  // Product price
  const productPrice = product.special_price || product.regular_price;

  // Calculate delivery charge considering free delivery offer.
  // Per-product overrides compete with the global amount — highest wins
  // (mirrors calculateFreeDeliveryQuote on the server, which is
  // authoritative for the amount actually charged).
  const baseDeliveryCharge = useMemo(() => {
    const globalAmount =
      deliveryOptions.find((d) => d.location === selectedDelivery)?.amount || 0;
    const override =
      selectedDelivery === "inside_dhaka"
        ? product.delivery_charge_inside_dhaka
        : product.delivery_charge_outside_dhaka;
    if (override === null || override === undefined) return globalAmount;
    return Math.max(globalAmount, Number(override) || 0);
  }, [deliveryOptions, selectedDelivery, product]);
  const isFreeDeliveryOffer = offer.offer_type === "free_delivery";
  const finalDeliveryCharge = isFreeDeliveryOffer ? 0 : baseDeliveryCharge;

  // Calculate offer discount
  const offerDiscount = useMemo(() => {
    if (offer.offer_type === "percentage") {
      return Math.round((productPrice * (offer.value || 0)) / 100);
    } else if (offer.offer_type === "value") {
      return offer.value || 0;
    }
    return 0; // free_delivery has no discount on subtotal
  }, [offer.offer_type, offer.value, productPrice]);

  // Calculate discounted subtotal
  const discountedSubtotal = Math.max(0, productPrice - offerDiscount);
  const totalAmount = discountedSubtotal + finalDeliveryCharge;

  // Fetch delivery options and payment gateways on mount
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        // Fetch delivery charges - use public endpoint
        const deliveryRes = await fetch("/api/delivery-charge");
        const deliveryJson = await deliveryRes.json();
        if (deliveryJson.success) {
          const activeDeliveryOptions = deliveryJson.data
            .filter((d: DeliveryOption) => d.status === "active")
            .sort((a: DeliveryOption) =>
              a.location === "inside_dhaka" ? -1 : 1
            );
          setDeliveryOptions(activeDeliveryOptions);
          // Pre-select first option
          if (activeDeliveryOptions.length > 0) {
            setSelectedDelivery(activeDeliveryOptions[0].location);
          }
        }

        // Fetch payment gateways - use public endpoint with product_id
        // The product_id filters gateways based on product payment configuration
        const gatewayRes = await fetch(`/api/gateway?product_id=${product._id}`);
        const gatewayJson = await gatewayRes.json();
        if (gatewayJson.success) {
          const activeGateways = gatewayJson.data;
          setPaymentGateways(activeGateways);
          // Pre-select COD if available, otherwise first gateway
          if (activeGateways.length > 0) {
            const codGateway = activeGateways.find(
              (g: PaymentGateway) => g.type === "cod"
            );
            setSelectedPayment(codGateway?.type || activeGateways[0].type);
          }
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        toast.error("Failed to load order settings");
      } finally {
        setLoading(false);
      }
    };

    if (open) {
      fetchSettings();
    }
  }, [open, product._id]);

  const handlePlaceOrder = async () => {
    // Validation
    if (!selectedDelivery) {
      toast.error("Please select a delivery option");
      return;
    }
    if (!selectedPayment) {
      toast.error("Please select a payment method");
      return;
    }
    if (!agreeToTerms) {
      toast.error("Please agree to the terms and conditions");
      return;
    }

    setIsPlacingOrder(true);

    try {
      // Get device fingerprint
      const fpPromise = FingerprintJS.load();
      const fp = await fpPromise;
      const result = await fp.get();

      // Get product variant (first active variant of the product)
      const variantRes = await fetch(
        `/api/products/variants?product_id=${product._id}&limit=1`
      );
      const variantJson = await variantRes.json();

      if (
        !variantJson.success ||
        !variantJson.data?.variants ||
        variantJson.data.variants.length === 0
      ) {
        toast.error("Product is not available for ordering");
        return;
      }

      const productVariantId = variantJson.data.variants[0]._id;

      // Prepare order payload
      const payload = {
        phone: customerInfo.phone,
        email: "",
        address: customerInfo.address,
        district: customerInfo.district || "",
        thana: customerInfo.thana || "",
        name: customerInfo.name,
        items: [
          {
            product_variant_id: productVariantId,
            quantity: 1,
            unit_price: productPrice,
          },
        ],
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: selectedPayment,
        payment_status: "unpaid",
        subtotal: discountedSubtotal,
        delivery_location: selectedDelivery,
        // Offer fields - apply the earned offer
        offer_discount_amount: offerDiscount,
        // Indicate free delivery offer to backend
        free_delivery: isFreeDeliveryOffer,
        notes: `Quick order from offer product. Offer: ${offer.title} (Source Order: ${sourceOrderId})`,
        device_id: result?.visitorId,
        // Bump order fields
        is_bump_order: true,
        parent_order_id: sourceOrderId,
      };

      // Create order
      const orderRes = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const orderJson = await orderRes.json();

      if (!orderJson.success) {
        const errorMessage =
          orderJson.error?.message ||
          orderJson.message ||
          "Failed to place order";
        toast.error(errorMessage);
        return;
      }

      const data = orderJson.data || {};
      const orderId = data.order_id;

      if (!orderId) {
        toast.error("Order created but no order ID returned");
        return;
      }

      toast.success("Order placed successfully!");
      onOpenChange(false);

      // Redirect based on payment method
      if (selectedPayment === "cod") {
        // For COD, redirect to success page
        if (onOrderSuccess) {
          onOrderSuccess(orderId);
        } else {
          window.location.href = `/order/success?order_id=${orderId}`;
        }
      } else if (data.GatewayPageURL) {
        // SSLCommerz payment
        window.location.href = data.GatewayPageURL;
      } else if (data.bkashURL) {
        // bKash payment
        window.location.href = data.bkashURL;
      } else {
        // Fallback
        if (onOrderSuccess) {
          onOrderSuccess(orderId);
        } else {
          window.location.href = `/order/success?order_id=${orderId}`;
        }
      }
    } catch (error: any) {
      console.error("Error placing order:", error);
      toast.error(error.message || "Failed to place order");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-purple-600" />
            Quick Order
          </DialogTitle>
          <DialogDescription>
            Complete your order for {product.title}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <span className="ml-2 text-sm text-gray-600">
              Loading options...
            </span>
          </div>
        ) : (
          <div className="space-y-4 mt-4">
            {/* Product Summary */}
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-16 h-16 bg-gray-200 rounded overflow-hidden flex-shrink-0">
                {product.images && product.images[0] ? (
                  <Image
                    src={getFullUrl(product.images[0])}
                    alt={product.title}
                    width={64}
                    height={64}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-6 h-6 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm line-clamp-2">
                  {product.title}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-semibold text-blue-600">
                    ৳{productPrice.toFixed(2)}
                  </span>
                  {product.special_price &&
                    product.special_price < product.regular_price && (
                      <span className="text-xs text-gray-400 line-through">
                        ৳{product.regular_price.toFixed(2)}
                      </span>
                    )}
                </div>
              </div>
            </div>

            <Separator />

            {/* Customer Info Summary */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">
                Delivery Details (from previous order)
              </h3>
              <div className="text-sm text-gray-600 space-y-1 p-3 bg-blue-50 rounded-lg">
                <p>
                  <span className="font-medium">Name:</span> {customerInfo.name}
                </p>
                <p>
                  <span className="font-medium">Phone:</span>{" "}
                  {customerInfo.phone}
                </p>
                <p>
                  <span className="font-medium">Address:</span>{" "}
                  {customerInfo.address}
                </p>
                {(customerInfo.district || customerInfo.thana) && (
                  <p>
                    <span className="font-medium">Location:</span>{" "}
                    {customerInfo.district}
                    {customerInfo.district && customerInfo.thana && ", "}
                    {customerInfo.thana}
                  </p>
                )}
              </div>
            </div>

            <Separator />

            {/* Delivery Options */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2 text-gray-700">
                <Truck className="w-4 h-4 text-green-600" />
                Delivery Option
              </h3>
              {deliveryOptions.length > 0 ? (
                <RadioGroup
                  value={selectedDelivery}
                  onValueChange={(value) =>
                    setSelectedDelivery(value as "inside_dhaka" | "outside_dhaka")
                  }
                >
                  {deliveryOptions.map((option) => (
                    <div
                      key={option._id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value={option.location} id={option._id} />
                        <Label
                          htmlFor={option._id}
                          className="cursor-pointer flex-1"
                        >
                          {option.location === "inside_dhaka"
                            ? "Inside Dhaka"
                            : "Outside Dhaka"}
                        </Label>
                      </div>
                      <span className="font-semibold text-blue-600">
                        ৳{option.amount}
                      </span>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <p className="text-sm text-red-600">
                  No delivery options available
                </p>
              )}
            </div>

            <Separator />

            {/* Payment Methods */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2 text-gray-700">
                <CreditCard className="w-4 h-4 text-purple-600" />
                Payment Method
              </h3>
              {paymentGateways.length > 0 ? (
                <RadioGroup
                  value={selectedPayment}
                  onValueChange={(value) =>
                    setSelectedPayment(value as "cod" | "bkash" | "sslcommerz")
                  }
                >
                  {paymentGateways.map((gateway) => (
                    <div
                      key={gateway._id}
                      className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <RadioGroupItem value={gateway.type} id={gateway._id} />
                      <Label
                        htmlFor={gateway._id}
                        className="cursor-pointer flex items-center gap-3 flex-1"
                      >
                        <div className="w-8 h-8 flex items-center justify-center">
                          {gateway.type === "cod" && (
                            <Image
                              src="/cod.png"
                              alt="COD"
                              width={32}
                              height={32}
                              className="rounded"
                            />
                          )}
                          {gateway.type === "bkash" && (
                            <Image
                              src="/bkash.png"
                              alt="Bkash"
                              width={32}
                              height={32}
                              className="rounded"
                            />
                          )}
                          {gateway.type === "sslcommerz" && (
                            <Image
                              src="/sslcommerz.png"
                              alt="SSLCommerz"
                              width={32}
                              height={32}
                              className="rounded"
                            />
                          )}
                        </div>
                        <span className="font-medium">{gateway.title}</span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <p className="text-sm text-red-600">
                  No payment methods available
                </p>
              )}
            </div>

            <Separator />

            {/* Offer Badge */}
            <div className="flex items-center justify-between p-2.5 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-purple-600" />
                <span className="text-sm font-medium text-purple-900">
                  {offer.title}
                </span>
              </div>
              <span className="text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 py-1 rounded font-medium">
                {offer.offer_type === "percentage"
                  ? `${offer.value}% off`
                  : offer.offer_type === "free_delivery"
                  ? "Free Delivery"
                  : `${(offer.value || 0).toFixed(2)} off`}
              </span>
            </div>

            <Separator />

            {/* Order Summary */}
            <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium">৳{productPrice.toFixed(2)}</span>
              </div>
              {offerDiscount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-purple-600">Offer Discount:</span>
                  <span className="font-medium text-purple-600">
                    -৳{offerDiscount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Delivery Charge:</span>
                <span
                  className={`font-medium ${
                    isFreeDeliveryOffer ? "text-green-600" : ""
                  }`}
                >
                  {isFreeDeliveryOffer
                    ? "FREE"
                    : `৳${baseDeliveryCharge.toFixed(2)}`}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <span>Total:</span>
                <span className="text-blue-600">
                  ৳{totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="flex items-start gap-3">
              <Checkbox
                id="terms"
                checked={agreeToTerms}
                onCheckedChange={(checked) =>
                  setAgreeToTerms(checked as boolean)
                }
              />
              <Label
                htmlFor="terms"
                className="text-sm text-gray-600 cursor-pointer"
              >
                I agree to the terms and conditions of this order
              </Label>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPlacingOrder}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder || !agreeToTerms}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {isPlacingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Place Order
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
