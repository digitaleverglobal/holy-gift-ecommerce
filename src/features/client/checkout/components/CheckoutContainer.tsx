"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { useCartWithDetails } from "@/hooks/useCartWithDetails";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { OrderForm } from "@/features/client/product/components/OrderForm";
import { IOrderFormData } from "@/features/client/product/types/product";
import { Loader2 } from "lucide-react";

export function CheckoutContainer() {
  const router = useRouter();
  const { items: cartItems, clearCart } = useCartStore();
  const { items, loading, error, getTotal } = useCartWithDetails();

  const [isMounted, setIsMounted] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  //   const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const [orderForm, setOrderForm] = useState<IOrderFormData>({
    userName: "",
    phoneNumber: "",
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

  // Handle mount state
  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  const courierFee = useMemo(() => {
    return orderForm.courierOption === "outside_dhaka" ? 120 : 60;
  }, [orderForm.courierOption]);

  // Calculate with coupon
  const couponDiscount = appliedCoupon?.discount_amount || 0;
  const discountedSubtotal = Math.max(0, totalPrice - couponDiscount);
  const finalTotal = discountedSubtotal + courierFee;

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
      const response = await fetch("/api/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coupon_code: couponInput,
          cart_total: totalPrice,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        setCouponError(data.error?.message || "Invalid coupon code");
        return;
      }

      const coupon = data.data;
      setAppliedCoupon(coupon);
      setOrderForm((prev) => ({
        ...prev,
        coupon_code: couponInput,
        coupon_discount_amount: coupon.discount_amount,
        applied_coupon: coupon,
      }));
      toast.success(`Coupon applied! You saved ৳${coupon.discount_amount}`);
    } catch (error) {
      setCouponError("Failed to validate coupon");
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

  const handlePlaceOrder = async () => {
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      !orderForm.district ||
      !orderForm.thana ||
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

      const payload = {
        phone: orderForm.phoneNumber,
        email: "",
        address: orderForm.address,
        district: orderForm.district,
        thana: orderForm.thana,
        name: orderForm.userName,
        items: orderItems,
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: orderForm.paymentMethod,
        payment_status: "unpaid",
        subtotal: discountedSubtotal,
        delivery_location:
          orderForm.courierOption === "inside_dhaka"
            ? "inside_dhaka"
            : "outside_dhaka",
        notes: orderForm.notes || undefined,
        coupon_code: orderForm.coupon_code || undefined,
        coupon_discount_amount: orderForm.coupon_discount_amount || 0,
      };

      // Get device fingerprint
      const fpPromise = FingerprintJS.load();
      const fp = await fpPromise;
      const result = await fp.get();

      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, device_id: result?.visitorId }),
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
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 md:py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  // Show error if cart details failed to load
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 md:py-8">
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
      // Checkout mode
      isCheckoutMode={true}
      cartItems={items}
      cartProductIds={cartProductIds}
      cartPaymentConfigs={cartPaymentConfigs}
    />
  );
}
