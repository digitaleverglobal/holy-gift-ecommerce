"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { useCartWithDetails } from "@/hooks/useCartWithDetails";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { OrderForm } from "@/features/client/product/components/OrderForm";
import {
  IOrderFormData,
  ICustomerOffer,
} from "@/features/client/product/types/product";
import {
  useSpinReward,
  spinDiscountOf,
  spinFreeDeliveryOf,
  spinRewardCodeOf,
} from "@/features/client/spin-and-win/hooks/useSpinReward";
import { Loader2 } from "lucide-react";
import LoadingComponent from "@/features/admin/pos/components/LoadingComponent";
import { useSession } from "next-auth/react";
import { useOrderFormSettings } from "@/features/admin/order-form-settings/hooks/useOrderFormSettings";

export function CheckoutContainer() {
  const router = useRouter();
  const { data: session } = useSession();
  const { items: cartItems, clearCart } = useCartStore();
  const { items, loading, error, getTotal } = useCartWithDetails();

  // Fetch order form settings
  const { settings: formSettings } = useOrderFormSettings();

  const [isMounted, setIsMounted] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  //   const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const [orderForm, setOrderForm] = useState<IOrderFormData>({
    userName: "",
    phoneNumber: "",
    email: "",
    address: "",
    district: "",
    thana: "",
    courierOption: "",
    paymentMethod: "",
    agreeToTerms: true,
    coupon_code: "",
    coupon_discount_amount: 0,
    applied_coupon: undefined,
  });

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Offer state - extended type to track which product the offer applies to
  const [appliedOffer, setAppliedOffer] = useState<
    (ICustomerOffer & { forProductId?: string }) | null
  >(null);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);

  // 🎁 Spin & Win reward, evaluated server-side against the live cart.
  const spinRewardItems = useMemo(
    () =>
      items.map((item) => ({
        product_variant_id: item.product_variant_id,
        quantity: item.quantity,
      })),
    [items],
  );
  const spinReward = useSpinReward(orderForm.phoneNumber, spinRewardItems);

  // Handle mount state
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Auto-fill form data if user is logged in
  useEffect(() => {
    if (session?.user && session.user.role === "customer") {
      const user = session.user;
      setOrderForm((prev) => ({
        ...prev,
        userName: user.name || prev.userName,
        phoneNumber: user.phone || prev.phoneNumber,
        address: user.address || prev.address,
        district: user.district || prev.district,
        thana: user.thana || prev.thana,
      }));
    }
  }, [session]);

  // Redirect if cart is empty (but not if we just placed an order)
  useEffect(() => {
    if (isMounted && cartItems.length === 0 && !orderPlaced) {
      toast.error("Your cart is empty");
      router.push("/");
    }
  }, [isMounted, cartItems, router, orderPlaced]);

  // Calculate totals
  const subtotal = useMemo(() => getTotal(), [items, getTotal]);

  const totalPrice = useMemo(() => {
    return items.reduce((total, item) => {
      const price =
        item.variant_special_price ||
        item.variant_price ||
        item.product_id.special_price ||
        item.product_id.regular_price;
      return total + price * item.quantity;
    }, 0);
  }, [items]);

  // Effective delivery charge — reported back by OrderForm (global vs
  // per-product charges, highest wins, after free-delivery waivers).
  const [courierFee, setCourierFee] = useState(0);

  // 🎁 Product gifts — any cart product with a configured gift contributes
  // one (the customer picks the variant here)
  const productGifts = useMemo(() => {
    return items
      .map((item) => {
        const gift = (item.product_id as any).gift_product;
        const rawVariants = Array.isArray(gift?.variant_ids)
          ? gift.variant_ids
          : [];
        const variants = rawVariants
          .map((v: any) => ({
            variant_id: String(v?._id ?? v),
            sku: v?.SKU || "",
          }))
          .filter((v: any) => v.variant_id && v.variant_id !== "undefined");
        if (!variants.length) return null;
        const giftProductId = String(
          gift.product_id?._id ?? gift.product_id ?? "",
        );
        if (!giftProductId || giftProductId === String(item.product_id._id))
          return null;
        const giftProduct =
          typeof gift.product_id === "object" ? gift.product_id : null;
        return {
          source_product_id: String(item.product_id._id),
          gift_product_id: giftProductId,
          price: Number(gift.price) || 0,
          required_quantity: Math.max(1, Number(gift.required_quantity) || 1),
          gift_quantity: Math.max(1, Number(gift.gift_quantity) || 1),
          title: giftProduct?.title || "Gift product",
          image: giftProduct?.images?.[0] || "",
          variants,
        };
      })
      .filter((gift): gift is NonNullable<typeof gift> => gift !== null);
  }, [items]);

  // Chosen variant per product gift (defaults to the first one)
  const [productGiftVariantMap, setProductGiftVariantMap] = useState<
    Record<string, string>
  >({});
  useEffect(() => {
    if (productGifts.length === 0) return;
    setProductGiftVariantMap((prev) => {
      const next = { ...prev };
      productGifts.forEach((gift) => {
        if (!next[gift.source_product_id]) {
          next[gift.source_product_id] = gift.variants[0].variant_id;
        }
      });
      return next;
    });
  }, [productGifts]);

  // 🎁 Total cost of product gifts that currently meet their buy-X condition
  const productGiftsTotal = useMemo(
    () =>
      productGifts.reduce((sum, gift) => {
        const bought = items
          .filter(
            (item) => String(item.product_id._id) === gift.source_product_id,
          )
          .reduce((s, item) => s + item.quantity, 0);
        const units =
          Math.floor(bought / Math.max(1, gift.required_quantity || 1)) *
          Math.max(1, gift.gift_quantity || 1);
        return sum + (Number(gift.price) || 0) * units;
      }, 0),
    [productGifts, items],
  );

  // Note: couponDiscount and offerDiscountAmount are used in discountedSubtotal calculation
  // offerDiscountAmount is defined later in the component as a useMemo, so we reference appliedOffer here
  const couponDiscount = appliedCoupon?.discount_amount || 0;

  // Enhanced name for order summary - show all cart items
  const enhancedName = useMemo(() => {
    if (items.length === 0) return "";
    if (items.length === 1) {
      return items[0].product_id.title;
    }
    return `${items.length} items in cart`;
  }, [items]);

  // Current price - total of all items
  const currentPrice = useMemo(() => {
    return totalPrice;
  }, [totalPrice]);

  // Get product IDs from cart for gateway filtering
  const cartProductIds = useMemo(() => {
    return items.map((item) => item.product_id._id).join(",");
  }, [items]);

  // Analyze cart items for payment configurations
  const cartPaymentConfigs = useMemo(() => {
    return items.map((item) => ({
      payment_option: item.product_id.payment_option || "no-payment",
      partial_payment_amount: item.product_id.partial_payment_amount || 0,
      quantity: item.quantity,
      unit_price:
        item.variant_special_price ||
        item.variant_price ||
        item.product_id.special_price ||
        item.product_id.regular_price,
    }));
  }, [items]);

  const handleOrderFormChange = (field: string, value: string | boolean) => {
    setOrderForm((prev) => ({ ...prev, [field]: value }));
  };

  const validatePhoneNumber = (phone: string) => {
    const cleaned = phone.replace(/\D/g, "");
    const validPrefixes = ["013", "014", "015", "016", "017", "018", "019"];
    const isValid =
      cleaned.length === 11 &&
      validPrefixes.some((prefix) => cleaned.startsWith(prefix));
    return { isValid, cleaned };
  };

  const validateCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponError("Please enter a coupon code");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      // Prepare cart items for product/category validation
      // Note: category_id is not available in cart items, but it's optional in the API
      const cartItems = items.map((item) => {
        const price =
          item.variant_special_price ||
          item.variant_price ||
          item.product_id.special_price ||
          item.product_id.regular_price;

        return {
          product_id: item.product_id._id,
          quantity: item.quantity,
          price: price,
        };
      });

      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coupon_code: couponInput.trim(),
          items: cartItems,
          // For backward compatibility
          order_total: totalPrice,
        }),
      });

      const data = await response.json();

      if (data.success && data.valid) {
        setAppliedCoupon({
          ...data.coupon,
          eligible_items: data.eligible_items,
          eligible_subtotal: data.eligible_subtotal,
          non_eligible_subtotal: data.non_eligible_subtotal,
        });
        setOrderForm((prev) => ({
          ...prev,
          coupon_code: data.coupon.coupon_code,
          coupon_discount_amount: data.coupon.discount_amount,
          applied_coupon: data.coupon,
        }));
        setCouponInput("");
        toast.success(
          `Coupon applied! You saved ৳${data.coupon.discount_amount}`,
        );
      } else {
        setCouponError(data.message || "Invalid coupon code");
        setAppliedCoupon(null);
        setOrderForm((prev) => ({
          ...prev,
          coupon_code: "",
          coupon_discount_amount: 0,
          applied_coupon: undefined,
        }));
      }
    } catch (error) {
      setCouponError("Failed to validate coupon. Please try again.");
      console.error("Coupon validation error:", error);
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
    setOrderForm((prev) => ({
      ...prev,
      coupon_code: "",
      coupon_discount_amount: 0,
      applied_coupon: undefined,
    }));
    toast.success("Coupon removed");
  };

  // Fetch customer offers when phone number is complete (for multiple products)
  const fetchCustomerOffers = async (phoneNumber: string) => {
    if (items.length === 0) return;

    setOfferLoading(true);
    setOfferError(null);

    // Get all product IDs from cart
    const productIds = items.map((item) => item.product_id._id);

    console.log("🔍 Fetching customer offers for checkout...", {
      phoneNumber,
      productIds,
    });

    try {
      // Fetch offers for each product and combine results
      const offerPromises = productIds.map(async (productId) => {
        const res = await fetch(
          `/api/customer/offers?phone=${phoneNumber}&product_id=${productId}`,
        );
        const json = await res.json();
        const offers = json.data?.offers || json.offers || [];
        return offers.map((offer: any) => ({
          ...offer,
          forProductId: productId,
        }));
      });

      const allOffersArrays = await Promise.all(offerPromises);
      const allOffers = allOffersArrays.flat();

      console.log("📦 Customer offers response:", allOffers);

      if (allOffers.length > 0) {
        // Apply the first valid offer (you could also combine offers or let user choose)
        const offer = allOffers[0];
        console.log("✅ Applying offer:", offer);
        setAppliedOffer(offer);
        setOrderForm((prev) => ({
          ...prev,
          applied_offer: offer,
        }));
        toast.success(`Special offer applied: ${offer.title}`);
      } else {
        console.log("❌ No offers found");
        setAppliedOffer(null);
        setOrderForm((prev) => ({
          ...prev,
          applied_offer: undefined,
        }));
      }
    } catch (error) {
      console.error("Error fetching customer offers:", error);
      setAppliedOffer(null);
    } finally {
      setOfferLoading(false);
    }
  };

  const removeOffer = () => {
    setAppliedOffer(null);
    setOfferError(null);
    setOrderForm((prev) => ({
      ...prev,
      applied_offer: undefined,
    }));
  };

  // Memoize removeOffer to avoid dependency issues
  const memoizedRemoveOffer = useRef(removeOffer);
  memoizedRemoveOffer.current = removeOffer;

  // Fetch customer offers when phone number changes (debounced)
  useEffect(() => {
    const phoneNumber = orderForm.phoneNumber;
    if (phoneNumber.length === 11 && Number(phoneNumber)) {
      // Use a timeout to debounce the offer fetch
      const timer = setTimeout(() => {
        fetchCustomerOffers(phoneNumber);
      }, 800);
      return () => clearTimeout(timer);
    } else if (phoneNumber.length === 0) {
      // Clear offer if phone number is cleared
      memoizedRemoveOffer.current();
    }
  }, [orderForm.phoneNumber, items]);

  // Calculate offer discount amount
  const offerDiscountAmount = useMemo(() => {
    if (!appliedOffer) return 0;

    // For free delivery, no discount on subtotal
    if (appliedOffer.offer_type === "free_delivery") {
      return 0;
    }

    // Find the cart item that the offer applies to
    const applicableItem = items.find(
      (item) => item.product_id._id === appliedOffer.forProductId,
    );

    if (!applicableItem) {
      // If no specific product, apply to total
      if (appliedOffer.offer_type === "percentage") {
        return Math.round((totalPrice * (appliedOffer.value || 0)) / 100);
      }
      return Math.min(appliedOffer.value || 0, totalPrice);
    }

    const itemPrice =
      applicableItem.variant_special_price ||
      applicableItem.variant_price ||
      applicableItem.product_id.special_price ||
      applicableItem.product_id.regular_price;
    const itemTotal = itemPrice * applicableItem.quantity;

    if (appliedOffer.offer_type === "percentage") {
      return Math.round((itemTotal * (appliedOffer.value || 0)) / 100);
    }
    return Math.min(appliedOffer.value || 0, itemTotal);
  }, [appliedOffer, items, totalPrice]);

  // Check if offer is free delivery
  const isFreeDeliveryOffer = appliedOffer?.offer_type === "free_delivery";

  // 🎁 Server-computed reward values, used for display only.
  const spinDiscount = spinDiscountOf(spinReward);
  const spinFreeDelivery = spinFreeDeliveryOf(spinReward);

  // Subtotal sent to the API deliberately EXCLUDES the spin discount —
  // the server subtracts its own recomputed amount, so including it here
  // would double-discount the order.
  const discountedSubtotal = Math.max(
    0,
    totalPrice - couponDiscount - offerDiscountAmount,
  );
  // Free delivery waiver: if offer is free_delivery, courier fee is waived
  const finalCourierFee =
    isFreeDeliveryOffer || spinFreeDelivery ? 0 : courierFee;
  const finalTotal =
    Math.max(0, discountedSubtotal - spinDiscount) +
    finalCourierFee +
    productGiftsTotal;

  const handlePlaceOrder = async () => {
    // Validate required fields based on settings
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      (formSettings?.show_district &&
        formSettings?.district_required &&
        !orderForm.district) ||
      (formSettings?.show_thana &&
        formSettings?.thana_required &&
        !orderForm.thana) ||
      (formSettings?.show_email &&
        formSettings?.email_required &&
        !orderForm.email) ||
      !orderForm.courierOption ||
      !orderForm.paymentMethod ||
      !orderForm.agreeToTerms
    ) {
      toast.error("Please fill in all required fields and agree to terms");
      return;
    }

    const validation = validatePhoneNumber(orderForm.phoneNumber);
    if (!validation.isValid) {
      toast.error("Please enter a valid Bangladesh mobile number");
      return;
    }

    if (orderForm.address.length < 5) {
      toast.error("Please enter a valid address (minimum 5 characters)");
      return;
    }

    // setIsPlacingOrder(true);

    try {
      // Prepare order items from cart
      const orderItems = items.map((item) => ({
        product_variant_id: item.product_variant_id,
        quantity: item.quantity,
        unit_price:
          item.variant_special_price ||
          item.variant_price ||
          item.product_id.special_price ||
          item.product_id.regular_price,
      }));

      // 🎁 Product gift lines — only when the buy-X condition is met;
      // the server re-validates eligibility, quantity and price.
      const productGiftLines = productGifts
        .map((gift) => {
          const bought = items
            .filter(
              (item) =>
                String(item.product_id._id) === gift.source_product_id,
            )
            .reduce((sum, item) => sum + item.quantity, 0);
          const units =
            Math.floor(
              bought / Math.max(1, gift.required_quantity || 1),
            ) * Math.max(1, gift.gift_quantity || 1);
          return { gift, units };
        })
        .filter((entry) => entry.units > 0)
        .map((entry) => ({
          product_variant_id:
            productGiftVariantMap[entry.gift.source_product_id] ||
            entry.gift.variants[0].variant_id,
          quantity: entry.units,
          unit_price: entry.gift.price,
          is_gift: true,
        }));

      const payload = {
        phone: orderForm.phoneNumber,
        email: "",
        address: orderForm.address,
        district: orderForm.district,
        thana: orderForm.thana,
        name: orderForm.userName,
        items: [...orderItems, ...productGiftLines],
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: orderForm.paymentMethod,
        payment_status: "unpaid",
        subtotal: discountedSubtotal + productGiftsTotal,
        delivery_location:
          orderForm.courierOption === "inside_dhaka"
            ? "inside_dhaka"
            : "outside_dhaka",
        notes: orderForm.notes || undefined,
        // Coupon fields - include all required fields for backend validation
        coupon_id: appliedCoupon?._id,
        coupon_code: appliedCoupon?.coupon_code,
        coupon_discount_type: appliedCoupon?.discount_type,
        coupon_discount_amount: appliedCoupon?.discount_amount || 0,
        coupon_amount: appliedCoupon?.coupon_amount,
        // Offer fields
        offer_discount_amount: offerDiscountAmount || 0,
        // 🎁 Spin & Win — the code only. The server re-validates the
        // reward and recomputes the discount from database prices.
        spin_reward_code: spinRewardCodeOf(spinReward),
        // 🎁 Product gifts — products whose configured gift applies
        product_gift_source_ids: productGifts.map((g) => g.source_product_id),
      };

      // Get device fingerprint
      const fpPromise = FingerprintJS.load();
      const fp = await fpPromise;
      const result = await fp.get();

      // Get Facebook tracking data for order attribution
      const fbTrackingData = (() => {
        if (typeof window !== "undefined") {
          const stored = sessionStorage.getItem("fb_ad_tracking");
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              const { stored_at, ...trackingData } = parsed;
              console.log("🔍 Facebook tracking data from sessionStorage:", trackingData);
              return trackingData;
            } catch (e) {
              console.error("Failed to parse Facebook tracking data:", e);
            }
          } else {
            console.log("ℹ️ No Facebook tracking data found in sessionStorage");
          }
        }
        return null;
      })();

      console.log("🔍 Sending Facebook tracking data to API:", fbTrackingData);

      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          device_id: result?.visitorId,
          facebook_tracking: fbTrackingData,
        }),
      });

      const json = await res.json();

      if (!json?.success) {
        const errorMessage =
          json?.error?.details?.[0]?.message ||
          json?.error?.message ||
          "Failed to create order";
        toast.error(errorMessage);
        return;
      }

      const data = json.data || {};

      toast.success("Order placed successfully!");

      // Mark order as placed to prevent empty cart redirect
      setOrderPlaced(true);

      // Clear cart after successful order
      clearCart();

      // Redirect based on payment method
      if (orderForm.paymentMethod === "cod") {
        const successUrl = `/order/success?order_id=${data.order_id}`;
        if (data.offers && data.offers.length > 0) {
          // Encode offers data as base64 to pass via URL
          const offersData = JSON.stringify(data.offers);
          const encodedOffers = btoa(unescape(encodeURIComponent(offersData)));
          window.location.href = `${successUrl}&offers=${encodedOffers}`;
        } else {
          window.location.href = successUrl;
        }
      } else if (data.GatewayPageURL) {
        // SSLCommerz payment
        window.location.href = data.GatewayPageURL;
      } else if (data.bkashURL) {
        // bKash payment
        window.location.href = data.bkashURL;
      } else if (data.order_id) {
        // Fallback for other cases
        const successUrl = `/order/success?order_id=${data.order_id}`;
        window.location.href = successUrl;
      }
    } catch (error: any) {
      console.error("Error placing order:", error);
      toast.error(error.message || "Failed to place order");
    }
  };

  // Show loading state until mounted to prevent hydration mismatch
  if (!isMounted || loading) {
    return (
      <div className="max-w-7xl min-h-[calc(100vh-10rem)] mx-auto flex justify-center items-center px-4 sm:px-6 lg:px-8">
        <LoadingComponent />
      </div>
    );
  }

  // Show error if cart details failed to load
  if (error) {
    return (
      <div className="max-w-7xl min-h-[calc(100vh-13rem)] mx-auto flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="text-blue-600 hover:underline"
          >
            Go back to shop
          </button>
        </div>
      </div>
    );
  }

  return (
    <OrderForm
      enhancedName={enhancedName}
      currentPrice={currentPrice}
      quantity={1} // Not used in checkout (multiple items)
      totalPrice={totalPrice}
      courierFee={courierFee}
      orderForm={orderForm}
      onOrderFormChange={handleOrderFormChange}
      onPlaceOrder={handlePlaceOrder}
      onDeliveryAmountChange={setCourierFee}
      productGifts={productGifts.map((gift) => ({
        ...gift,
        selected_variant_id:
          productGiftVariantMap[gift.source_product_id] ||
          gift.variants[0].variant_id,
      }))}
      onProductGiftVariantSelect={(sourceId, variantId) =>
        setProductGiftVariantMap((prev) => ({
          ...prev,
          [sourceId]: variantId,
        }))
      }
      // Coupon props
      couponInput={couponInput}
      setCouponInput={setCouponInput}
      onValidateCoupon={validateCoupon}
      onRemoveCoupon={removeCoupon}
      appliedCoupon={appliedCoupon}
      couponLoading={couponLoading}
      couponError={couponError}
      discountedSubtotal={discountedSubtotal}
      finalTotal={finalTotal}
      // Offer props
      appliedOffer={appliedOffer}
      onRemoveOffer={removeOffer}
      offerDiscountAmount={offerDiscountAmount}
      // Spin & Win reward (server-evaluated)
      spinReward={spinReward}
      // Checkout mode
      isCheckoutMode={true}
      cartItems={items}
      cartProductIds={cartProductIds}
      cartPaymentConfigs={cartPaymentConfigs}
    />
  );
}
