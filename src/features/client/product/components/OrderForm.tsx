"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  User,
  HandCoins,
  Package,
  Smartphone,
  Landmark,
  CreditCard,
  Loader2,
  Mail,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { CampaignProductSelector } from "./CampaignProductSelector";
import { getVariantAttributes } from "@/features/admin/products/lib/api/productService";
import { bangladeshCities, thanasByCity } from "../lib/bangladesh-locations";
import {
  IDeliveryCharge,
  IPaymentGateway,
  IOrderFormProps,
} from "../types/product";
import { formatPrice, validatePhoneNumber } from "../util";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useOrderFormSettings } from "@/features/admin/order-form-settings/hooks/useOrderFormSettings";

export function OrderForm({
  enhancedName,
  currentPrice,
  quantity,
  totalPrice,
  orderForm,
  onOrderFormChange,
  onPlaceOrder,
  onQuantityChange,
  campaign,
  selectedCampaignProduct,
  campaignGift,
  onGiftVariantSelect,
  productGifts,
  onProductGiftVariantSelect,
  currentProductSlug,
  onCampaignProductSelect,
  // Coupon props
  couponInput,
  setCouponInput,
  onValidateCoupon,
  onRemoveCoupon,
  appliedCoupon,
  couponLoading,
  couponError,
  discountedSubtotal,
  finalTotal,
  // Offer props
  appliedOffer,
  onRemoveOffer,
  offerDiscountAmount,
  currentProductId,
  onDeliveryAmountChange,
  // Spin & Win reward (server-evaluated)
  spinReward,
  // Product payment configuration
  productPaymentOption,
  productPartialPaymentAmount,
  // Checkout mode
  isCheckoutMode = false,
  cartItems = [],
  cartProductIds,
  cartPaymentConfigs,
}: IOrderFormProps) {
  const [deliveryOptions, setDeliveryOptions] = useState<IDeliveryCharge[]>([]);
  const [loadingCharges, setLoadingCharges] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gateways, setGateways] = useState<IPaymentGateway[]>([]);
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [freeDeliveryQuote, setFreeDeliveryQuote] = useState<{
    is_free_delivery: boolean;
    free_delivery_reason: "product" | "cart_total" | null;
    amount_remaining: number;
    delivery_charges?: Record<"inside_dhaka" | "outside_dhaka", number>;
  } | null>(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [availableThanas, setAvailableThanas] = useState<string[]>([]);
  // 🎁 Human-readable gift variant labels (e.g. "M • Red") — same source
  // the campaign product selector uses.
  const [giftVariantLabels, setGiftVariantLabels] = useState<
    Record<string, string>
  >({});
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);

  // Fetch order form settings
  const { settings: formSettings, loading: loadingSettings } =
    useOrderFormSettings();

  // Resolve gift variant labels once per gift (campaign + product gifts)
  useEffect(() => {
    const allVariants = [
      ...(campaignGift?.variants || []),
      ...(productGifts?.flatMap((gift) => gift.variants) || []),
    ];
    const unique = allVariants.filter(
      (variant, index, arr) =>
        variant.variant_id &&
        arr.findIndex((v) => v.variant_id === variant.variant_id) === index,
    );
    if (unique.length === 0) return;
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        unique.map(async (variant) => {
          try {
            const response = await getVariantAttributes(variant.variant_id);
            const attributes = response.data.attributes || [];
            const label = attributes
              .map((attr: any) => attr.attribute_item_id?.item_name || "")
              .filter(Boolean)
              .join(" • ");
            return [variant.variant_id, label || variant.sku || "Option"];
          } catch {
            return [variant.variant_id, variant.sku || "Option"];
          }
        }),
      );
      if (!cancelled) setGiftVariantLabels(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, [campaignGift, productGifts]);

  // Update available thanas when district changes
  useEffect(() => {
    if (orderForm.district) {
      setAvailableThanas(thanasByCity[orderForm.district] || []);
      // Reset thana selection when district changes
      if (
        orderForm.thana &&
        !thanasByCity[orderForm.district]?.includes(orderForm.thana)
      ) {
        onOrderFormChange("thana", "");
      }
    } else {
      setAvailableThanas([]);
    }
  }, [orderForm.district]);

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
        // Pass product_ids for cart or product_id for single product
        let url = "/api/gateway";
        if (isCheckoutMode && cartProductIds) {
          url = `/api/gateway?product_ids=${cartProductIds}`;
        } else if (currentProductId) {
          url = `/api/gateway?product_id=${currentProductId}`;
        }

        const res = await fetch(url, { cache: "no-store" });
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
  }, [currentProductId, cartProductIds, isCheckoutMode]);

  // 🎁 Campaign gift units follow the buy-X rule against the selected quantity
  const campaignGiftUnits = useMemo(() => {
    if (!campaignGift) return 0;
    return (
      Math.floor(
        quantity / Math.max(1, campaignGift.required_quantity || 1),
      ) * Math.max(1, campaignGift.gift_quantity || 1)
    );
  }, [campaignGift, quantity]);

  // 🎁 Gift units apply only once the buy-X rule is met — computed from the
  // quantity actually being bought (product-page quantity or cart quantities)
  const productGiftsInCondition = useMemo(() => {
    return (productGifts || [])
      .map((gift) => {
        const boughtQty = isCheckoutMode
          ? cartItems
              .filter(
                (item: any) =>
                  String(item.product_id?._id || item.product_id) ===
                  gift.source_product_id,
              )
              .reduce((sum, item: any) => sum + (Number(item.quantity) || 0), 0)
          : quantity;
        const units =
          Math.floor(boughtQty / Math.max(1, gift.required_quantity || 1)) *
          Math.max(1, gift.gift_quantity || 1);
        return { gift, units };
      })
      .filter((entry) => entry.units > 0)
      .map((entry) => ({ ...entry.gift, gift_quantity: entry.units }));
  }, [productGifts, isCheckoutMode, cartItems, quantity]);

  useEffect(() => {
    if (!orderForm.courierOption) return;
    const items = isCheckoutMode
      ? cartItems.map((item) => ({
          product_id: item.product_id?._id || item.product_id,
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
        }))
      : selectedCampaignProduct
        ? // Campaign page: the quote must price the SELECTED campaign
          // product (by variant), not the page's product, so its
          // per-product delivery charge is applied.
          [{ product_variant_id: selectedCampaignProduct.variant_id, quantity }]
        : currentProductId
          ? [{ product_id: currentProductId, quantity }]
          : [];
    if (items.length === 0) return;

    // 🎁 The campaign gift is part of the checkout — the quote must price
    // the customer's chosen gift variant at the gift price and know which
    // campaign it belongs to.
    const giftVariantId =
      campaignGift?.selected_variant_id ||
      campaignGift?.variants?.[0]?.variant_id;
    if (campaignGift && giftVariantId && campaignGiftUnits > 0) {
      items.push({
        product_id: undefined as any,
        product_variant_id: giftVariantId,
        quantity: campaignGiftUnits,
      });
    }

    // 🎁 Product-level gifts — only once the buy-X condition is met
    productGiftsInCondition.forEach((gift) => {
      const variantId =
        gift.selected_variant_id || gift.variants?.[0]?.variant_id;
      if (variantId) {
        items.push({
          product_id: undefined as any,
          product_variant_id: variantId,
          quantity: gift.gift_quantity,
        });
      }
    });

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items,
            delivery_location: orderForm.courierOption,
            campaign_id: campaignGift?.campaign_id,
            gift_source_product_ids: productGiftsInCondition.length
              ? productGiftsInCondition.map((g) => g.source_product_id)
              : undefined,
            discounted_subtotal: Math.max(
              0,
              totalPrice +
                (campaignGift?.price || 0) -
                Number(appliedCoupon?.discount_amount || 0) -
                (appliedOffer?.offer_type === "free_delivery"
                  ? 0
                  : Number(offerDiscountAmount || 0)),
            ),
          }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (result.success) setFreeDeliveryQuote(result.data);
      } catch (quoteError) {
        if (!(quoteError instanceof DOMException && quoteError.name === "AbortError")) {
          setFreeDeliveryQuote(null);
        }
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    appliedCoupon?.discount_amount,
    appliedOffer?.offer_type,
    campaignGift,
    campaignGiftUnits,
    cartItems,
    currentProductId,
    isCheckoutMode,
    offerDiscountAmount,
    orderForm.courierOption,
    productGiftsInCondition,
    quantity,
    selectedCampaignProduct,
    totalPrice,
  ]);

  // 🎁 Only an applicable reward affects pricing. The amounts themselves
  // come from the server — nothing monetary is derived here.
  const activeSpinDiscount =
    spinReward?.is_applicable && !spinReward.free_delivery
      ? spinReward.discount_amount
      : 0;
  const spinFreeDelivery = Boolean(
    spinReward?.is_applicable && spinReward.free_delivery,
  );

  const selectedDeliveryAmount = useMemo(() => {
    // Prefer the server-resolved charge (global vs per-product, highest
    // wins) from the quote; fall back to the global charge amount.
    const resolved =
      freeDeliveryQuote?.delivery_charges?.[
        orderForm.courierOption as "inside_dhaka" | "outside_dhaka"
      ];
    const match = deliveryOptions.find(
      (d) => d.location === orderForm.courierOption,
    );
    const baseAmount = resolved ?? (match ? match.amount : 0);
    // If free delivery offer is applied, delivery is free
    if (
      appliedOffer?.offer_type === "free_delivery" ||
      freeDeliveryQuote?.is_free_delivery ||
      spinFreeDelivery
    ) {
      return 0;
    }
    return baseAmount;
  }, [
    deliveryOptions,
    orderForm.courierOption,
    appliedOffer,
    freeDeliveryQuote,
    spinFreeDelivery,
  ]);

  // 🎁 Total cost of product gifts that currently meet their buy-X condition
  const productGiftsTotal = useMemo(
    () =>
      productGiftsInCondition.reduce(
        (sum, gift) =>
          sum +
          (Number(gift.price) || 0) * Math.max(1, gift.gift_quantity || 1),
        0,
      ),
    [productGiftsInCondition],
  );

  // Calculate effective subtotal after coupon and offer discounts
  // (🎁 gift prices are part of what the customer pays)
  const effectiveSubtotal = useMemo(() => {
    let subtotal =
      totalPrice +
      (campaignGift && campaignGiftUnits > 0
        ? campaignGift.price * campaignGiftUnits
        : 0) +
      productGiftsTotal;

    // Apply coupon discount
    if (appliedCoupon && appliedCoupon.discount_amount) {
      subtotal -= appliedCoupon.discount_amount;
    }

    // Apply offer discount (not for free_delivery as that's handled separately)
    if (appliedOffer && offerDiscountAmount && appliedOffer.offer_type !== "free_delivery") {
      subtotal -= offerDiscountAmount;
    }

    // Apply the Spin & Win reward discount
    subtotal -= activeSpinDiscount;

    // Ensure subtotal doesn't go below 0
    return Math.max(0, subtotal);
  }, [
    totalPrice,
    campaignGift,
    campaignGiftUnits,
    productGiftsTotal,
    appliedCoupon,
    appliedOffer,
    offerDiscountAmount,
    activeSpinDiscount,
  ]);

  const totalWithDelivery = useMemo(() => {
    return effectiveSubtotal + selectedDeliveryAmount;
  }, [effectiveSubtotal, selectedDeliveryAmount]);

  // Report the effective delivery charge to the host page (order summary,
  // analytics) so it always matches what this form displays.
  useEffect(() => {
    onDeliveryAmountChange?.(selectedDeliveryAmount);
  }, [selectedDeliveryAmount, onDeliveryAmountChange]);

  // Calculate the correct final total including delivery
  const calculatedFinalTotal = useMemo(() => {
    return totalWithDelivery;
  }, [totalWithDelivery]);

  const selectedGateway = useMemo(() => {
    return gateways.find((g) => g.type === orderForm.paymentMethod);
  }, [gateways, orderForm.paymentMethod]);
  const payableNow = useMemo(() => {
    if (!selectedGateway) return 0;
    const full = calculatedFinalTotal;

    // Handle cart checkout with multiple products
    if (isCheckoutMode && cartPaymentConfigs && cartPaymentConfigs.length > 0) {
      // Check if any product requires payment
      const hasFullPayment = cartPaymentConfigs.some(
        (c) => c.payment_option === "full-payment",
      );
      const hasPartialPayment = cartPaymentConfigs.some(
        (c) => c.payment_option === "partial-payment",
      );
      const requiresPayment = hasFullPayment || hasPartialPayment;

      if (requiresPayment) {
        // Ignore gateway config - calculate based on product configs
        let fullPaymentTotal = 0;
        let partialPaymentTotal = 0;

        for (const config of cartPaymentConfigs) {
          if (config.payment_option === "full-payment") {
            // Add full item total
            fullPaymentTotal += config.unit_price * config.quantity;
          } else if (config.payment_option === "partial-payment") {
            // Add partial amount × quantity
            partialPaymentTotal +=
              config.partial_payment_amount * config.quantity;
          }
          // no-payment products contribute to due amount
        }

        // Payable now = full products + partial amounts
        // If full-payment exists, include delivery charge in Pay Now
        // Otherwise delivery charge goes to Due amount
        let payable = fullPaymentTotal + partialPaymentTotal;
        if (hasFullPayment) {
          payable += selectedDeliveryAmount;
        }
        return Math.min(payable, full); // Don't exceed total
      }

      // All products are no-payment - use gateway config
      if (selectedGateway.type === "cod") return 0;
      const opt = selectedGateway.charge_option;
      if (!opt || opt === "full_payment") return full;
      if (opt === "delivery_charge_only") return selectedDeliveryAmount;
      if (opt === "percentage") {
        const p = Math.max(
          0,
          Math.min(100, selectedGateway.percentage_value || 0),
        );
        // Calculate percentage on product subtotal only, then add delivery
        const productSubtotal = Math.max(0, full - selectedDeliveryAmount);
        return Math.round((productSubtotal * p) / 100) + selectedDeliveryAmount;
      }
      if (opt === "fixed_amount") {
        // Apply fixed amount to product subtotal only, then add delivery
        const productSubtotal = Math.max(0, full - selectedDeliveryAmount);
        return Math.min(productSubtotal, Math.max(0, selectedGateway.fixed_amount || 0)) + selectedDeliveryAmount;
      }
      return full;
    }

    // Single product checkout
    if (productPaymentOption === "full-payment") {
      return full;
    } else if (
      productPaymentOption === "partial-payment" &&
      productPartialPaymentAmount
    ) {
      return Math.max(0, Math.min(full, productPartialPaymentAmount));
    }

    // Use gateway configuration
    if (selectedGateway.type === "cod") return 0;
    const opt = selectedGateway.charge_option;
    if (!opt || opt === "full_payment") return full;
    if (opt === "delivery_charge_only") return selectedDeliveryAmount;
    if (opt === "percentage") {
      const p = Math.max(
        0,
        Math.min(100, selectedGateway.percentage_value || 0),
      );
      // Calculate percentage on product subtotal only, then add delivery
      const productSubtotal = Math.max(0, full - selectedDeliveryAmount);
      return Math.round((productSubtotal * p) / 100) + selectedDeliveryAmount;
    }
    if (opt === "fixed_amount") {
      // Apply fixed amount to product subtotal only, then add delivery
      const productSubtotal = Math.max(0, full - selectedDeliveryAmount);
      return Math.min(productSubtotal, Math.max(0, selectedGateway.fixed_amount || 0)) + selectedDeliveryAmount;
    }
    return full;
  }, [
    selectedGateway,
    calculatedFinalTotal,
    selectedDeliveryAmount,
    productPaymentOption,
    productPartialPaymentAmount,
    isCheckoutMode,
    cartPaymentConfigs,
    appliedCoupon,
    offerDiscountAmount,
  ]);

  const dueOnDelivery = useMemo(() => {
    if (!selectedGateway) return 0;
    const full = calculatedFinalTotal;
    if (selectedGateway.type === "cod") return full;
    const due = full - payableNow;
    return due < 0 ? 0 : due;
  }, [calculatedFinalTotal, payableNow, selectedGateway]);

  const handlePlaceOrder = async () => {
    setIsPlacingOrder(true);
    try {
      await onPlaceOrder();
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <div id="order-form-section" className="max-w-7xl mx-auto py-4 md:py-8">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-[#333333] mb-1">
          Complete Your Order
        </h2>
        <p className="text-gray-600">
          Fill in your details to place your order
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column - Customer Information & Options */}
        <div className="lg:col-span-2 space-y-5">
          {/* Customer Information Card */}
          <Card className="border border-gray-200 shadow-sm gap-1">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2 text-gray-900">
                <User className="w-5 h-5 text-blue-600" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label
                    htmlFor="userName"
                    className="text-sm font-medium text-gray-700"
                  >
                    Full Name *
                  </Label>
                  <Input
                    id="userName"
                    placeholder="Enter your full name"
                    value={orderForm.userName}
                    onChange={(e) =>
                      onOrderFormChange("userName", e.target.value)
                    }
                    className="h-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="phoneNumber"
                    className="text-sm font-medium text-gray-700"
                  >
                    Phone Number *
                  </Label>
                  <div className="flex">
                    <div className="flex items-center px-3 bg-gray-100 border border-r-0 border-gray-300 rounded-l-md">
                      <span className="text-sm font-medium text-gray-700">
                        +88
                      </span>
                    </div>
                    <Input
                      id="phoneNumber"
                      placeholder="018XX-XXX-XXX"
                      value={orderForm.phoneNumber}
                      onChange={(e) => {
                        const value = e.target.value;
                        const validation = validatePhoneNumber(value);

                        // Clear phone error when user starts typing
                        if (phoneError) setPhoneError(null);

                        // Only allow digits and format the input
                        const cleanValue = value.replace(/\D/g, "");
                        if (cleanValue.length <= 11) {
                          onOrderFormChange("phoneNumber", cleanValue);
                        }

                        // Show validation error for invalid numbers
                        if (cleanValue.length >= 11 && !validation.isValid) {
                          setPhoneError(
                            "Please enter a valid Bangladesh mobile number",
                          );
                        }
                      }}
                      onBlur={() => {
                        if (orderForm.phoneNumber) {
                          const validation = validatePhoneNumber(
                            orderForm.phoneNumber,
                          );
                          if (!validation.isValid) {
                            setPhoneError(
                              "Please enter a valid Bangladesh mobile number",
                            );
                          }
                        }
                      }}
                      className={`h-10 rounded-l-none border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${
                        phoneError
                          ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                          : ""
                      }`}
                      maxLength={11}
                    />
                  </div>
                  {phoneError && (
                    <p className="text-sm text-red-600 mt-1">{phoneError}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Enter 11-digit mobile number.
                  </p>
                </div>
              </div>

              {/* Email field - conditional based on settings */}
              {formSettings?.show_email && (
                <div className="space-y-1">
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-gray-700"
                  >
                    Email {formSettings.email_required && "*"}
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={orderForm.email || ""}
                      onChange={(e) =>
                        onOrderFormChange("email", e.target.value)
                      }
                      className="h-10 pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {formSettings.email_required
                      ? "Email is required"
                      : "Optional - for order updates"}
                  </p>
                </div>
              )}

              {/* District, Thana, and Area/Village fields */}
              {(formSettings?.show_district || formSettings?.show_thana) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* District field - conditional */}
                  {formSettings?.show_district && (
                    <div className="space-y-1">
                      <Label
                        htmlFor="district"
                        className="text-sm font-medium text-gray-700"
                      >
                        District {formSettings.district_required && "*"}
                      </Label>
                      <Popover
                        open={districtOpen}
                        onOpenChange={setDistrictOpen}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={districtOpen}
                            className="h-10 w-full justify-between border-gray-300 hover:border-blue-500 focus:border-blue-500 focus:ring-blue-500"
                          >
                            {orderForm.district
                              ? bangladeshCities.find(
                                  (city) => city === orderForm.district,
                                )
                              : "Select district..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 max-h-[60vh]">
                          <Command>
                            <CommandInput placeholder="Search district..." />
                            <CommandEmpty>No district found.</CommandEmpty>
                            <CommandGroup className="max-h-[50vh] overflow-y-auto">
                              {bangladeshCities.map((city) => (
                                <CommandItem
                                  key={city}
                                  value={city}
                                  onSelect={(currentValue) => {
                                    onOrderFormChange(
                                      "district",
                                      currentValue === orderForm.district
                                        ? ""
                                        : currentValue,
                                    );
                                    setDistrictOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      orderForm.district === city
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  {city}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <p className="text-xs text-gray-500 mt-1">
                        {formSettings.district_required
                          ? "District is required"
                          : "Optional - Select your district"}
                      </p>
                    </div>
                  )}

                  {/* Thana field - conditional */}
                  {formSettings?.show_thana && (
                    <div className="space-y-1">
                      <Label
                        htmlFor="thana"
                        className="text-sm font-medium text-gray-700"
                      >
                        Thana {formSettings.thana_required && "*"}
                      </Label>
                      <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={thanaOpen}
                            disabled={
                              !orderForm.district ||
                              availableThanas.length === 0
                            }
                            className="h-10 w-full justify-between border-gray-300 hover:border-blue-500 focus:border-blue-500 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {orderForm.thana
                              ? availableThanas.find(
                                  (thana) => thana === orderForm.thana,
                                )
                              : orderForm.district
                                ? "Select thana..."
                                : "Select district first"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 max-h-[60vh]">
                          <Command>
                            <CommandInput placeholder="Search thana..." />
                            <CommandEmpty>No thana found.</CommandEmpty>
                            <CommandGroup className="max-h-[50vh] overflow-y-auto">
                              {availableThanas.map((thana) => (
                                <CommandItem
                                  key={thana}
                                  value={thana}
                                  onSelect={(currentValue) => {
                                    onOrderFormChange(
                                      "thana",
                                      currentValue === orderForm.thana
                                        ? ""
                                        : currentValue,
                                    );
                                    setThanaOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      orderForm.thana === thana
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  {thana}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <p className="text-xs text-gray-500 mt-1">
                        {orderForm.district
                          ? formSettings.thana_required
                            ? "Thana is required"
                            : "Optional - Select your thana"
                          : "Please select a district first"}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <Label
                  htmlFor="address"
                  className="text-sm font-medium text-gray-700"
                >
                  Delivery Address *
                </Label>
                <Textarea
                  id="address"
                  placeholder="e.g. House #, Road #, Area, etc."
                  value={orderForm.address}
                  onChange={(e) => {
                    const value = e.target.value;
                    onOrderFormChange("address", value);

                    // Clear address error when user starts typing
                    if (addressError) setAddressError(null);

                    // Validate length
                    if (value.length > 0 && value.length < 5) {
                      setAddressError("Address must be at least 5 characters");
                    }
                  }}
                  onBlur={() => {
                    if (orderForm.address && orderForm.address.length < 5) {
                      setAddressError("Address must be at least 5 characters");
                    }
                  }}
                  className={`min-h-[80px] resize-none border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${
                    addressError
                      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                      : ""
                  }`}
                />
                {addressError && (
                  <p className="text-sm text-red-600 mt-1">{addressError}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Please provide your complete delivery address (minimum 5
                  characters)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Options Card */}
          <Card className="border border-gray-200 shadow-sm gap-1">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2 text-gray-900">
                <Package className="w-5 h-5 text-green-600" />
                Delivery Options
              </CardTitle>
            </CardHeader>
            <CardContent className="">
              {loadingCharges ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-sm text-gray-600">
                    Loading delivery options...
                  </span>
                </div>
              ) : error ? (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <span className="text-sm text-red-600">{error}</span>
                </div>
              ) : deliveryOptions.length > 0 ? (
                <RadioGroup
                  value={orderForm.courierOption}
                  onValueChange={(value) =>
                    onOrderFormChange("courierOption", value)
                  }
                  className="space-y-2 grid md:grid-cols-2"
                >
                  {deliveryOptions.map((opt) => (
                    <div
                      key={opt._id}
                      className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer h-full"
                    >
                      <RadioGroupItem
                        value={opt.location}
                        id={`delivery-${opt._id}`}
                      />
                      <Label
                        htmlFor={`delivery-${opt._id}`}
                        className="flex-1 cursor-pointer flex justify-between items-center"
                      >
                        <span className="font-medium text-gray-900">
                          {opt.location === "inside_dhaka"
                            ? "Inside Dhaka"
                            : "Outside Dhaka"}
                        </span>
                        <span className="font-semibold text-blue-600">
                          ৳
                          {freeDeliveryQuote?.delivery_charges?.[
                            opt.location as "inside_dhaka" | "outside_dhaka"
                          ] ?? opt.amount}
                        </span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No delivery options available</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Method Card */}
          <Card className="border border-gray-200 shadow-sm gap-1">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2 text-gray-900">
                <CreditCard className="w-5 h-5 text-purple-600" />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 ">
              {loadingGateways ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-sm text-gray-600">
                    Loading payment methods...
                  </span>
                </div>
              ) : gatewayError ? (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <span className="text-sm text-red-600">{gatewayError}</span>
                </div>
              ) : gateways.length > 0 ? (
                <div className="space-y-2">
                  <RadioGroup
                    value={orderForm.paymentMethod}
                    onValueChange={(value) =>
                      onOrderFormChange("paymentMethod", value)
                    }
                    className="space-y-2"
                  >
                    {gateways.map((g) => (
                      <div
                        key={g.type}
                        className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <RadioGroupItem
                          value={g.type}
                          id={`payment-${g.type}`}
                        />
                        <Label
                          htmlFor={`payment-${g.type}`}
                          className="flex-1 cursor-pointer flex items-center gap-3"
                        >
                          <div className="w-8 h-8 flex items-center justify-center">
                            {g.type === "cod" && (
                              <Image
                                src="/cod.png"
                                alt="COD"
                                width={32}
                                height={32}
                                className="rounded"
                              />
                            )}
                            {g.type === "bkash" && (
                              <Image
                                src="/bkash.png"
                                alt="Bkash"
                                width={32}
                                height={32}
                                className="rounded"
                              />
                            )}
                            {g.type === "sslcommerz" && (
                              <Image
                                src="/sslcommerz.png"
                                alt="SSLCommerz"
                                width={32}
                                height={32}
                                className="rounded"
                              />
                            )}
                          </div>
                          <span className="font-medium text-gray-900">
                            {g.title}
                          </span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>

                  {/* Payment Method Info */}
                  {selectedGateway && (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 flex items-center justify-center">
                          {selectedGateway.type === "cod" && (
                            <HandCoins className="w-5 h-5 text-green-600" />
                          )}
                          {selectedGateway.type === "bkash" && (
                            <Smartphone className="w-5 h-5 text-pink-600" />
                          )}
                          {selectedGateway.type === "sslcommerz" && (
                            <Landmark className="w-5 h-5 text-blue-600" />
                          )}
                        </div>
                        <div>
                          <h4 className="text-sm md:text-md font-medium text-gray-900 mb-1">
                            {selectedGateway.type === "cod" &&
                              "Cash on Delivery"}
                            {selectedGateway.type === "bkash" &&
                              "bKash Mobile Payment"}
                            {selectedGateway.type === "sslcommerz" &&
                              "Online Payment Gateway"}
                          </h4>
                          <p className="text-xs md:text-sm text-gray-600">
                            {selectedGateway.type === "cod" &&
                              "Pay cash when your order is delivered to your doorstep."}
                            {selectedGateway.type === "bkash" &&
                              "You'll be redirected to bKash for secure payment."}
                            {selectedGateway.type === "sslcommerz" &&
                              "Pay using cards, mobile banking, or internet banking."}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No payment methods available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Order Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 space-y-6">
            {/* Campaign Product Selector - Show for any active campaign */}
            {campaign && (
              <Card className="border-2 border-blue-200 py-0 bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardContent className="p-4">
                  <CampaignProductSelector
                    products={campaign.products}
                    campaignId={campaign._id}
                    currentProductSlug={currentProductSlug}
                    selectedProduct={selectedCampaignProduct}
                    onProductSelect={onCampaignProductSelect || (() => {})}
                    className="space-y-4"
                  />
                </CardContent>
              </Card>
            )}

            {/* Order Summary */}
            <Card className="border border-gray-200 shadow gap-1">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Cart Items Display (Checkout Mode) */}
                {isCheckoutMode && cartItems && cartItems.length > 0 ? (
                  <div className="space-y-3">
                    <h3 className="font-medium text-sm text-gray-700">
                      Cart Items ({cartItems.length})
                    </h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {cartItems.map((item: any) => {
                        const price =
                          item.variant_special_price ||
                          item.variant_price ||
                          item.product_id.special_price ||
                          item.product_id.regular_price;
                        const variantText = item.selected_attributes
                          ?.map((attr: any) => attr.item_name)
                          .filter(Boolean)
                          .join(" / ");

                        return (
                          <div
                            key={item.product_variant_id}
                            className="flex gap-2 p-2 border rounded-lg bg-white"
                          >
                            <div className="relative w-12 h-12 rounded bg-gray-100 flex-shrink-0">
                              <Image
                                src={getFullUrl(
                                  item.variant_image ||
                                    item.product_id.images[0],
                                )}
                                alt={item.product_id.title}
                                fill
                                className="object-cover rounded"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-xs line-clamp-1">
                                {item.product_id.title}
                              </h4>
                              {variantText && (
                                <p className="text-xs text-gray-500">
                                  {variantText}
                                </p>
                              )}
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-xs text-gray-600">
                                  Qty: {item.quantity}
                                </span>
                                <span className="font-semibold text-xs">
                                  {formatPrice(price * item.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <Separator />
                  </div>
                ) : (
                  /* Single Product Display */
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Product:</span>
                      <span className="font-medium text-gray-900 text-right flex-1 ml-4 truncate">
                        {enhancedName}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Unit Price:</span>
                      <span className="font-medium text-gray-900">
                        {formatPrice(currentPrice)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm items-center">
                      <span className="text-gray-600">Quantity:</span>
                      {onQuantityChange ? (
                        <div className="flex items-center border rounded-md bg-white">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const newQuantity = Math.max(1, quantity - 1);
                              onQuantityChange(newQuantity);
                            }}
                            disabled={quantity <= 1}
                            className="px-2 py-1 h-7 hover:bg-gray-100 transition-colors"
                          >
                            -
                          </Button>
                          <span className="px-3 py-1 text-sm min-w-[2.5rem] text-center font-medium bg-gray-50 border-x">
                            {quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const newQuantity = quantity + 1;
                              onQuantityChange(newQuantity);
                            }}
                            className="px-2 py-1 h-7 hover:bg-gray-100 transition-colors"
                          >
                            +
                          </Button>
                        </div>
                      ) : (
                        <span className="font-medium text-gray-900">
                          {quantity}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 🎁 Campaign gift product — fixed bonus, only once its
                    buy-X condition is met */}
                {campaignGift && campaignGiftUnits > 0 && (
                  <div className="flex gap-2 p-2 border border-amber-200 rounded-lg bg-amber-50">
                    <div className="relative w-12 h-12 rounded bg-white flex-shrink-0 overflow-hidden">
                      {campaignGift.image ? (
                        <Image
                          src={getFullUrl(campaignGift.image)}
                          alt={campaignGift.title}
                          fill
                          className="object-cover rounded"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-amber-500">
                          <Gift className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-xs line-clamp-1 flex items-center gap-1">
                        <Gift className="w-3 h-3 text-amber-600" />
                        {campaignGift.title}
                      </h4>
                      <p className="text-[10px] uppercase tracking-wide text-amber-700 font-semibold">
                        Campaign Gift
                      </p>
                      {/* Customer picks their giftable variant (size etc.) */}
                      {campaignGift.variants &&
                        campaignGift.variants.length > 1 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {campaignGift.variants.map((variant) => {
                              const isSelected =
                                variant.variant_id ===
                                (campaignGift.selected_variant_id ||
                                  campaignGift.variants[0]?.variant_id);
                              return (
                                <button
                                  key={variant.variant_id}
                                  type="button"
                                  onClick={() =>
                                    onGiftVariantSelect?.(variant.variant_id)
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-all ${
                                    isSelected
                                      ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                                      : "bg-white text-gray-700 border-gray-200 hover:border-amber-400"
                                  }`}
                                >
                                  {giftVariantLabels[variant.variant_id] ||
                                    variant.label ||
                                    variant.sku ||
                                    "Option"}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-gray-600">
                          Qty: {campaignGiftUnits}
                        </span>
                        <span className="font-semibold text-xs">
                          {formatPrice(campaignGift.price * campaignGiftUnits)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 🎁 Product-level gifts — only when their condition is met */}
                {productGiftsInCondition.map((gift) => {
                  const selectedVariantId =
                    gift.selected_variant_id ||
                    gift.variants?.[0]?.variant_id;
                  const giftQty = Math.max(1, gift.gift_quantity || 1);
                  return (
                    <div
                      key={gift.source_product_id}
                      className="flex gap-2 p-2 border border-amber-200 rounded-lg bg-amber-50"
                    >
                      <div className="relative w-12 h-12 rounded bg-white flex-shrink-0 overflow-hidden">
                        {gift.image ? (
                          <Image
                            src={getFullUrl(gift.image)}
                            alt={gift.title}
                            fill
                            className="object-cover rounded"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-amber-500">
                            <Gift className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-xs line-clamp-1 flex items-center gap-1">
                          <Gift className="w-3 h-3 text-amber-600" />
                          {gift.title}
                        </h4>
                        <p className="text-[10px] uppercase tracking-wide text-amber-700 font-semibold">
                          Gift
                          {gift.gift_quantity > 1
                            ? ` × ${gift.gift_quantity}`
                            : ""}
                        </p>
                        {gift.variants.length > 1 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {gift.variants.map((variant) => {
                              const isSelected =
                                variant.variant_id === selectedVariantId;
                              return (
                                <button
                                  key={variant.variant_id}
                                  type="button"
                                  onClick={() =>
                                    onProductGiftVariantSelect?.(
                                      gift.source_product_id,
                                      variant.variant_id,
                                    )
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-all ${
                                    isSelected
                                      ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                                      : "bg-white text-gray-700 border-gray-200 hover:border-amber-400"
                                  }`}
                                >
                                  {giftVariantLabels[variant.variant_id] ||
                                    variant.label ||
                                    variant.sku ||
                                    "Option"}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-gray-600">
                            Qty: {giftQty}
                          </span>
                          <span className="font-semibold text-xs">
                            {formatPrice((Number(gift.price) || 0) * giftQty)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium text-gray-900">
                      {formatPrice(
                        totalPrice +
                          (campaignGift && campaignGiftUnits > 0
                            ? campaignGift.price * campaignGiftUnits
                            : 0) +
                          productGiftsTotal,
                      )}
                    </span>
                  </div>

                  {/* Coupon Section - Hide input if offer is applied */}
                  {!appliedOffer && (
                    <div className="space-y-2 py-2 border-t border-gray-100">
                      {appliedCoupon ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center space-x-2">
                              <span className="text-green-600 font-medium">
                                Coupon Applied:
                              </span>
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                {appliedCoupon.coupon_code}
                              </span>
                            </div>
                            <button
                              onClick={onRemoveCoupon}
                              className="text-red-500 hover:text-red-700 text-xs"
                              type="button"
                            >
                              Remove
                            </button>
                          </div>
                          {appliedCoupon.description && (
                            <div className="text-xs text-gray-500">
                              {appliedCoupon.description}
                            </div>
                          )}
                          <div className="flex justify-between text-sm">
                            <span className="text-green-600">Discount:</span>
                            <span className="font-medium text-green-600">
                              -{formatPrice(appliedCoupon.discount_amount)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex space-x-2 flex-wrap gap-1">
                            <input
                              type="text"
                              value={couponInput || ""}
                              onChange={(e) => setCouponInput?.(e.target.value)}
                              placeholder="Enter coupon code"
                              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                            />
                            <button
                              onClick={onValidateCoupon}
                              disabled={couponLoading || !couponInput?.trim()}
                              className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-md hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                              type="button"
                            >
                              {couponLoading ? "Applying..." : "Apply"}
                            </button>
                          </div>
                          {couponError && (
                            <div className="text-xs text-red-600">
                              {couponError}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Offer Section - Shows automatically applied offer */}
                  {appliedOffer && (
                    <div className="space-y-2 py-2 border-t border-gray-100">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-2">
                            <span className="text-purple-600 font-medium">
                              Special Offer Applied:
                            </span>
                            <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                              {appliedOffer.offer_type === "percentage"
                                ? `${appliedOffer.value}% off`
                                : appliedOffer.offer_type === "free_delivery"
                                ? "Free Delivery"
                                : formatPrice(appliedOffer.value || 0) + " off"}
                            </span>
                          </div>
                          {onRemoveOffer && (
                            <button
                              onClick={onRemoveOffer}
                              className="text-red-500 hover:text-red-700 text-xs"
                              type="button"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="text-xs text-gray-700">
                          {appliedOffer.title}
                          {/* {appliedOffer.description &&
                            ` - ${appliedOffer.description}`} */}
                        </div>
                        {appliedOffer.offer_type !== "free_delivery" && (
                          <div className="flex justify-between text-sm">
                            <span className="text-purple-600">
                              Offer Discount:
                            </span>
                            <span className="font-medium text-purple-600">
                              -{formatPrice(offerDiscountAmount || 0)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 🎁 Spin & Win reward — applied automatically, no code
                      to type. Shows a nudge when the cart is short. */}
                  {spinReward && (
                    <div
                      className={`rounded-lg border px-3 py-2.5 ${
                        spinReward.is_applicable
                          ? "border-primary/40 bg-primary/5"
                          : "border-amber-300 bg-amber-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2">
                          <Gift
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              spinReward.is_applicable
                                ? "text-primary"
                                : "text-amber-700"
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900">
                              Spin &amp; Win Reward
                              <span className="ml-1.5 font-bold text-primary">
                                {spinReward.label}
                              </span>
                            </p>
                            <p
                              className={`mt-0.5 text-xs ${
                                spinReward.is_applicable
                                  ? "text-gray-600"
                                  : "font-medium text-amber-800"
                              }`}
                            >
                              {spinReward.message}
                            </p>
                          </div>
                        </div>
                        {spinReward.is_applicable &&
                          !spinReward.free_delivery && (
                            <span className="shrink-0 text-sm font-bold text-green-600">
                              -{formatPrice(spinReward.discount_amount)}
                            </span>
                          )}
                        {spinReward.is_applicable && spinReward.free_delivery && (
                          <span className="shrink-0 text-sm font-bold text-green-600">
                            FREE
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Delivery:</span>
                    <span
                      className={`font-medium ${
                        appliedOffer?.offer_type === "free_delivery" ||
                        freeDeliveryQuote?.is_free_delivery ||
                        spinFreeDelivery
                          ? "text-green-600"
                          : "text-gray-900"
                      }`}
                    >
                      {orderForm.courierOption
                        ? appliedOffer?.offer_type === "free_delivery" ||
                          freeDeliveryQuote?.is_free_delivery ||
                          spinFreeDelivery
                          ? "FREE"
                          : `৳${selectedDeliveryAmount}`
                        : "TBD"}
                    </span>
                  </div>
                  {freeDeliveryQuote &&
                    !freeDeliveryQuote.is_free_delivery &&
                    freeDeliveryQuote.amount_remaining > 0 && (
                      <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-3 text-amber-900 shadow-sm">
                        <div className="rounded-full bg-amber-100 p-2">
                          <Truck className="h-5 w-5 text-amber-700" />
                        </div>
                        <p className="text-sm font-semibold">
                          Add {formatPrice(freeDeliveryQuote.amount_remaining)} more for free delivery!
                        </p>
                      </div>
                    )}
                  {freeDeliveryQuote?.is_free_delivery &&
                    appliedOffer?.offer_type !== "free_delivery" && (
                      <div className="flex items-center gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-800 shadow-sm">
                        <Truck className="h-5 w-5 shrink-0" />
                        <p className="text-sm font-semibold">
                          {freeDeliveryQuote.free_delivery_reason === "product"
                            ? "A product in this order qualifies for free delivery!"
                            : "Your cart total qualifies for free delivery!"}
                        </p>
                      </div>
                    )}
                </div>

                <Separator />

                <div className="space-y-2">
                  {(appliedCoupon || appliedOffer || activeSpinDiscount > 0) && (
                    <div className="flex justify-between text-sm">
                      <span className="text-green-600">
                        Discounted Subtotal:
                      </span>
                      <span className="font-medium text-green-600">
                        {formatPrice(effectiveSubtotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total:</span>
                    <span className="font-semibold text-lg text-gray-900">
                      {orderForm.courierOption
                        ? formatPrice(calculatedFinalTotal)
                        : "TBD"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Pay Now:</span>
                    <span className="font-semibold text-blue-600">
                      {orderForm.courierOption && orderForm.paymentMethod
                        ? formatPrice(payableNow)
                        : "TBD"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Due on Delivery:</span>
                    <span className="font-semibold text-green-600">
                      {orderForm.courierOption && orderForm.paymentMethod
                        ? formatPrice(dueOnDelivery)
                        : "TBD"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Terms and Place Order */}
            <Card className="border border-gray-200 py-0">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Checkbox
                    id="terms"
                    checked={orderForm.agreeToTerms}
                    onCheckedChange={(checked) =>
                      onOrderFormChange("agreeToTerms", checked as boolean)
                    }
                    className="mt-0.5 flex-shrink-0"
                  />
                  <Label
                    htmlFor="terms"
                    className="text-[10px] sm:text-sm text-gray-700 cursor-pointer leading-relaxed flex-1"
                  >
                    I agree to the{" "}
                    <a
                      href="/terms"
                      className="text-blue-600 hover:underline font-medium whitespace-nowrap"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Terms
                    </a>{" "}
                    and{" "}
                    <a
                      href="/privacy"
                      className="text-blue-600 hover:underline font-medium whitespace-nowrap"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Privacy Policy
                    </a>
                  </Label>
                </div>

                <Button
                  size="lg"
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                  onClick={handlePlaceOrder}
                  disabled={
                    isPlacingOrder ||
                    !orderForm.userName ||
                    !orderForm.phoneNumber ||
                    !validatePhoneNumber(orderForm.phoneNumber).isValid ||
                    !orderForm.address ||
                    orderForm.address.length < 5 ||
                    (formSettings?.show_district &&
                      formSettings?.district_required &&
                      !orderForm.district) ||
                    (formSettings?.show_thana &&
                      formSettings?.thana_required &&
                      !orderForm.thana) ||
                    (formSettings?.show_email &&
                      formSettings?.email_required &&
                      (!orderForm.email || !orderForm.email.includes("@"))) ||
                    !orderForm.courierOption ||
                    !orderForm.paymentMethod ||
                    !orderForm.agreeToTerms ||
                    !!phoneError ||
                    !!addressError
                  }
                >
                  {isPlacingOrder ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <CreditCard className="w-5 h-5 mr-2" />
                  )}
                  {isPlacingOrder ? "Placing Order..." : "Place Order"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
