"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  Package,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Truck,
  Home,
  Gift,
  Clock,
  X,
} from "lucide-react";
import { QuickOrderDialog } from "./QuickOrderDialog";
import Link from "next/link";
import { FaPrint, FaTruck } from "react-icons/fa";
import { getFullUrl } from "@/lib/uploadToCloud";
import { trackPurchase } from "@/lib/gtm-events";
import {
  getPendingPurchase,
  clearPendingPurchase,
  hasOrderTriggered,
  markOrderAsTriggered,
} from "@/lib/gtm-purchase-storage";
import { OrderConfirmationCard } from "./OrderConfirmationCard";
import { OrderTrackingTimeline } from "./OrderTrackingTimeline";

// Helper function for price formatting
const formatPrice = (price: number | undefined | null) => {
  if (price == null) return "৳0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
  }).format(price);
};

// Helper function to format date
const formatDate = (
  dateString: string | undefined,
  language: "bn" | "en" = "bn",
) => {
  if (!dateString) return "N/A";

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "N/A";

    return date.toLocaleDateString(language === "bn" ? "bn-BD" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (error) {
    return "N/A";
  }
};

interface OrderDetails {
  _id: string;
  reference_no?: string;
  invoice_id?: string;
  name?: string;
  phone?: string;
  address?: string;
  district?: string;
  city?: string;
  thana?: string;
  delivery_location?: "inside_dhaka" | "outside_dhaka";
  payment_method?: string;
  payment_status?: string;
  order_status?: string;
  subtotal: number;
  delivery_charge: number;
  total: number;
  // Original subtotal before any discounts
  original_subtotal?: number;
  // Coupon fields
  coupon_id?: string;
  coupon_code?: string;
  coupon_discount_type?: "percentage" | "amount";
  coupon_discount_amount?: number;
  coupon_amount?: number;
  // Offer discount field
  offer_discount_amount?: number;
  // 🎁 Spin & Win snapshot, written by the order route
  has_spin_reward?: boolean;
  spin_reward?: {
    reward_code?: string;
    campaign_name?: string;
    reward_type?: "percentage" | "fixed" | "free_product" | "free_shipping";
    reward_label?: string;
    discount_amount?: number;
    free_delivery?: boolean;
    free_product_title?: string;
    free_product_quantity?: number;
  };
  // Earned offers from this order
  earned_offers?: CustomerOffer[];
  items?: Array<{
    product_variant_id: {
      _id: string;
      product_id: {
        title: string;
        slug: string;
        images?: string[];
      };
      SKU: string;
      regular_price: number;
      special_price?: number;
    };
    quantity: number;
    unit_price: number;
    // Attribute names resolved server-side (e.g. ["M", "Red"])
    variant_attribute_names?: string[];
  }>;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  confirmation?: {
    enabled: boolean;
    eligible: boolean;
    maskedPhone?: string;
    successPageLanguage?: "bn" | "en";
  };
}

interface CustomerOffer {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value?: number; // optional for free_delivery
  validity?: number;
  source_product_id: string | { $oid: string }; // Handle both string and ObjectId format
  offer_image?: string; // Offer image URL
  products: Array<{
    _id: string;
    title: string;
    slug: string;
    images?: string[];
    regular_price: number;
    special_price?: number;
  }>;
}

// Session timeout duration (15 minutes of inactivity)
const SESSION_TIMEOUT_MS = 15 * 60 * 1000;

// Helper function to normalize source_product_id to string
const normalizeSourceProductId = (
  id: string | { $oid: string } | undefined,
): string => {
  if (!id) return "";
  if (typeof id === "string") return id;
  if (id.$oid) return id.$oid;
  return String(id);
};

export function OrderSuccess() {
  const searchParams = useSearchParams();
  const orderId = searchParams?.get("order_id");

  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refreshOrder = async () => {
    if (!orderId) return;
    const response = await fetch(`/api/order/${orderId}`, {
      cache: "no-store",
    });
    const json = await response.json();
    if (json.success) setOrderDetails(json.data);
  };
  const [earnedOffers, setEarnedOffers] = useState<CustomerOffer[]>([]);
  const [showOffersDialog, setShowOffersDialog] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<number>>(
    new Set(),
  );
  // Quick Order Dialog state - include full offer to apply it to the order
  const [quickOrderProduct, setQuickOrderProduct] = useState<{
    product: CustomerOffer["products"][0];
    offer: CustomerOffer;
  } | null>(null);
  const [showQuickOrderDialog, setShowQuickOrderDialog] = useState(false);

  const toggleDescription = (index: number) => {
    setExpandedDescriptions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const activityCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityTimeRef = useRef(Date.now());

  // Parse offers from order details (fetched from API)
  // Offers are stored in the order's earned_offers field on the server
  useEffect(() => {
    if (orderDetails?.earned_offers && orderDetails.earned_offers.length > 0) {
      console.log(
        "🔍 Found earned offers in order details:",
        orderDetails.earned_offers,
      );
      setEarnedOffers(orderDetails.earned_offers);
      setShowOffersDialog(true);
    }
  }, [orderDetails]);

  // Setup activity tracking for session-based offers
  useEffect(() => {
    if (!showOffersDialog || earnedOffers.length === 0) return;

    // Check if any offer is session-based (no validity)
    const hasSessionBasedOffer = earnedOffers.some((offer) => !offer.validity);
    if (!hasSessionBasedOffer) return;

    // Setup activity tracking
    const resetActivity = () => {
      lastActivityTimeRef.current = Date.now();
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((event) => {
      document.addEventListener(event, resetActivity);
    });

    // Check for inactivity every 30 seconds
    activityCheckIntervalRef.current = setInterval(() => {
      const now = Date.now();
      if (now - lastActivityTimeRef.current >= SESSION_TIMEOUT_MS) {
        // Inactivity detected - remove session-based offers and close dialog
        removeSessionBasedOffers();
        handleCloseDialog();
      }
    }, 30000);

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, resetActivity);
      });
      if (activityCheckIntervalRef.current) {
        clearInterval(activityCheckIntervalRef.current);
      }
    };
  }, [showOffersDialog, earnedOffers]);

  // Setup countdown for time-based offers
  useEffect(() => {
    if (!showOffersDialog || earnedOffers.length === 0) return;

    // Find the first offer with validity
    const offerWithValidity = earnedOffers.find((o) => o.validity);
    if (offerWithValidity && offerWithValidity.validity) {
      const expiryTime =
        Date.now() + offerWithValidity.validity * 60 * 60 * 1000;
      setTimeLeft(expiryTime);

      countdownIntervalRef.current = setInterval(() => {
        const remaining = expiryTime - Date.now();
        if (remaining <= 0) {
          handleCloseDialog();
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
          }
        } else {
          setTimeLeft(remaining);
        }
      }, 1000);

      return () => {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
        }
      };
    }
  }, [showOffersDialog, earnedOffers]);

  // Remove session-based offers from customer when dialog is closed
  const removeSessionBasedOffers = async () => {
    const sessionBasedOffers = earnedOffers.filter((offer) => !offer.validity);
    if (sessionBasedOffers.length === 0) return;

    try {
      // We need to get the phone number from order details
      if (orderDetails?.phone) {
        const phone = orderDetails.phone.startsWith("+")
          ? orderDetails.phone
          : `+88${orderDetails.phone}`;

        await fetch("/api/customer/offers", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone,
            offerIds: sessionBasedOffers.map((offer) =>
              normalizeSourceProductId(offer.source_product_id),
            ),
          }),
        });
      }
    } catch (err) {
      console.error("Error removing session-based offers:", err);
    }
  };

  const handleCloseDialog = () => {
    // Remove session-based offers before closing
    removeSessionBasedOffers();
    setShowOffersDialog(false);
    if (activityCheckIntervalRef.current) {
      clearInterval(activityCheckIntervalRef.current);
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
  };

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      handleCloseDialog();
    }
  };

  // Handle browser/tab close
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Remove session-based offers when user closes browser/tab
      const sessionBasedOffers = earnedOffers.filter(
        (offer) => !offer.validity,
      );
      if (sessionBasedOffers.length > 0 && orderDetails?.phone) {
        const phone = orderDetails.phone.startsWith("+")
          ? orderDetails.phone
          : `+88${orderDetails.phone}`;

        // Use sendBeacon for reliable delivery during page unload
        navigator.sendBeacon(
          "/api/customer/offers",
          JSON.stringify({
            phone,
            offerIds: sessionBasedOffers.map((offer) =>
              normalizeSourceProductId(offer.source_product_id),
            ),
          }),
        );
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [earnedOffers, orderDetails]);

  const formatTimeLeft = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);

    if (hours > 0) {
      return orderDetails?.confirmation?.successPageLanguage === "en"
        ? `${hours}h ${minutes}m ${seconds}s`
        : `${hours} ঘণ্টা ${minutes} মিনিট ${seconds} সেকেন্ড`;
    }
    return orderDetails?.confirmation?.successPageLanguage === "en"
      ? `${minutes}m ${seconds}s`
      : `${minutes} মিনিট ${seconds} সেকেন্ড`;
  };

  // Trigger GTM purchase event once per order
  useEffect(() => {
    if (!orderId) return;

    // Check if this order has already triggered a purchase event
    if (hasOrderTriggered(orderId)) {
      console.log("GTM purchase event already triggered for order:", orderId);
      return;
    }

    // Get pending purchase data from localStorage
    const pendingPurchase = getPendingPurchase();

    if (pendingPurchase && pendingPurchase.orderId === orderId) {
      // Trigger the purchase event
      trackPurchase({
        orderData: pendingPurchase.orderData,
        product: pendingPurchase.product,
        variant: pendingPurchase.variant,
        totalPrice: pendingPurchase.totalPrice,
        deliveryFee: pendingPurchase.deliveryFee,
        coupon: pendingPurchase.coupon,
        transactionId: pendingPurchase.transactionId,
        customerId: pendingPurchase.customerId,
      });

      // Clear the pending purchase data
      clearPendingPurchase();

      // Mark this order as triggered to prevent duplicate events
      markOrderAsTriggered(orderId);

      console.log("GTM purchase event triggered for order:", orderId);
    } else {
      console.log("No pending purchase data found for order:", orderId);
    }
  }, [orderId]);

  useEffect(() => {
    if (!orderId) {
      setError("Order ID not found");
      setLoading(false);
      return;
    }

    const fetchOrderDetails = async () => {
      try {
        const res = await fetch(`/api/order/${orderId}`);
        const json = await res.json();

        if (!json?.success) {
          throw new Error(
            json?.error?.message || "Failed to fetch order details",
          );
        }

        setOrderDetails(json.data);
      } catch (err: any) {
        setError(err?.message || "Failed to load order details");
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">আপনার অর্ডারের তথ্য লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (error || !orderDetails) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">❌</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            অর্ডারটি পাওয়া যায়নি
          </h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link href="/">
            <Button>
              <Home className="w-4 h-4 mr-2" />
              হোমপেজে ফিরে যান
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const language = orderDetails.confirmation?.successPageLanguage || "bn";
  const text = (bn: string, en: string) => (language === "bn" ? bn : en);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-semibold text-[#333333] mb-2">
            {text(
              "অর্ডার সফলভাবে সম্পন্ন হয়েছে!",
              "Order Placed Successfully!",
            )}
          </h1>
          <p className="text-gray-600 text-lg">
            {text(
              "অর্ডার করার জন্য ধন্যবাদ। আমরা আপনার অর্ডারটি পেয়েছি এবং শিগগিরই প্রক্রিয়া শুরু করব।",
              "Thank you for your order. We've received your request and will process it shortly.",
            )}
          </p>
        </div>

        {orderDetails.confirmation?.eligible && (
          <OrderConfirmationCard
            orderId={orderDetails._id}
            maskedPhone={orderDetails.confirmation.maskedPhone}
            language={language}
            onConfirmed={() => void refreshOrder()}
          />
        )}

        <OrderTrackingTimeline
          status={orderDetails.order_status || "pending"}
          language={language}
        />

        {/* Order Summary Card */}
        <Card className="mb-6">
          <CardHeader className=" border-b">
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <Package className="w-5 h-5" />
              {text("অর্ডারের সংক্ষিপ্ত তথ্য", "Order Summary")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  {text("অর্ডারের তথ্য", "Order Information")}
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {text("অর্ডার নম্বর:", "Order Number:")}
                    </span>
                    <span className="font-medium text-gray-900">
                      #
                      {orderDetails.invoice_id ||
                        orderDetails.reference_no ||
                        orderDetails._id}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {text("অর্ডারের তারিখ:", "Order Date:")}
                    </span>
                    <span className="font-medium text-gray-900">
                      {formatDate(
                        orderDetails.createdAt || orderDetails.created_at,
                        language,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {text("পেমেন্টের অবস্থা:", "Payment Status:")}
                    </span>
                    <span
                      className={`font-medium capitalize ${
                        orderDetails.payment_status === "paid"
                          ? "text-green-600"
                          : "text-orange-600"
                      }`}
                    >
                      {orderDetails.payment_status || "Pending"}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  {text("ডেলিভারির তথ্য", "Delivery Information")}
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div>
                      <span className="text-gray-600">
                        {text("যোগাযোগ:", "Contact:")}
                      </span>
                      <span className="font-medium text-gray-900 ml-1">
                        {orderDetails.name ||
                          text("দেওয়া হয়নি", "Not provided")}
                      </span>
                      <br />
                      <span className="text-gray-600">
                        {orderDetails.phone
                          ? `+88${orderDetails.phone}`
                          : text(
                              "ফোন নম্বর দেওয়া হয়নি",
                              "Phone not provided",
                            )}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div className="w-full">
                      <span className="text-gray-600">
                        {text("ঠিকানা:", "Address:")}
                      </span>
                      <span className="font-medium text-gray-900 ml-1">
                        {orderDetails.address ||
                          text("দেওয়া হয়নি", "Not provided")}
                      </span>
                      {(orderDetails.district || orderDetails.thana) && (
                        <div className="mt-1 space-y-0.5">
                          {orderDetails.district && (
                            <div>
                              <span className="text-gray-600">
                                {text("জেলা: ", "District: ")}
                              </span>
                              <span className="font-medium text-gray-900">
                                {orderDetails.district}
                              </span>
                            </div>
                          )}
                          {orderDetails.thana && (
                            <div>
                              <span className="text-gray-600">
                                {text("থানা: ", "Thana: ")}
                              </span>
                              <span className="font-medium text-gray-900">
                                {orderDetails.thana}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div>
                      <span className="text-gray-600">
                        {text("ডেলিভারি এলাকা:", "Delivery Zone:")}
                      </span>
                      <span className="font-medium text-gray-900 ml-1 capitalize">
                        {orderDetails.delivery_location?.replace("_", " ") ||
                          text("উল্লেখ করা হয়নি", "Not specified")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Separator className="my-6" />

            {/* Order Items */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-4">
                {text("অর্ডারের পণ্য", "Order Items")}
              </h3>
              <div className="space-y-4">
                {orderDetails.items && orderDetails.items.length > 0 ? (
                  orderDetails.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex gap-4 p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="w-16 h-16 bg-gray-200 rounded-md overflow-hidden flex-shrink-0">
                        {item.product_variant_id.product_id.images?.[0] ? (
                          <img
                            src={getFullUrl(
                              item.product_variant_id.product_id.images?.[0],
                            )}
                            alt={item.product_variant_id.product_id.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <Package className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 mb-1">
                          {item.product_variant_id.product_id.title}
                        </h4>
                        <p className="text-sm text-gray-600 mb-2">
                          {item.variant_attribute_names &&
                          item.variant_attribute_names.filter(Boolean).length >
                            0
                            ? item.variant_attribute_names
                                .filter(Boolean)
                                .join(" • ")
                            : `SKU: ${item.product_variant_id.SKU}`}
                        </p>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">
                            {text("পরিমাণ:", "Quantity:")} {item.quantity}
                          </span>
                          <div className="text-right">
                            <div className="font-semibold text-gray-900">
                              {formatPrice(item.unit_price)} × {item.quantity}
                            </div>
                            <div className="text-sm font-medium text-blue-600">
                              {formatPrice(item.unit_price * item.quantity)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p>
                      {text(
                        "এই অর্ডারে কোনো পণ্য পাওয়া যায়নি",
                        "No items found for this order",
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Separator className="my-6" />

            {/* Price Breakdown */}
            <div className="space-y-3">
              {/* Original Subtotal */}
              {orderDetails.original_subtotal &&
                orderDetails.original_subtotal > orderDetails.subtotal && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {text("পণ্যের মোট:", "Subtotal:")}
                    </span>
                    <span className="font-medium text-gray-900 line-through">
                      {formatPrice(orderDetails.original_subtotal)}
                    </span>
                  </div>
                )}

              {/* Discount Section - Show if any discount applied */}
              {((orderDetails.coupon_discount_amount || 0) > 0 ||
                (orderDetails.offer_discount_amount || 0) > 0 ||
                (orderDetails.spin_reward?.discount_amount || 0) > 0 ||
                orderDetails.spin_reward?.free_delivery ||
                Boolean(orderDetails.spin_reward?.free_product_title)) && (
                <div className="space-y-2 py-2 border-t border-b border-gray-100">
                  {/* Coupon Discount */}
                  {orderDetails.coupon_code &&
                    orderDetails.coupon_discount_amount &&
                    orderDetails.coupon_discount_amount > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center space-x-2">
                          <span className="text-green-600 font-medium">
                            {text("কুপন ছাড়:", "Coupon Discount:")}
                          </span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded font-medium">
                            {orderDetails.coupon_code}
                          </span>
                        </div>
                        <span className="font-medium text-green-600">
                          -{formatPrice(orderDetails.coupon_discount_amount)}
                        </span>
                      </div>
                    )}

                  {/* Offer Discount */}
                  {orderDetails.offer_discount_amount &&
                    orderDetails.offer_discount_amount > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-purple-600 font-medium">
                          {text("অফার ছাড়:", "Offer Discount:")}
                        </span>
                        <span className="font-medium text-purple-600">
                          -{formatPrice(orderDetails.offer_discount_amount)}
                        </span>
                      </div>
                    )}

                  {/* 🎁 Spin & Win reward — what the wheel actually gave */}
                  {orderDetails.spin_reward && (
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex min-w-0 items-center space-x-2">
                        <span className="font-medium text-amber-600">
                          {text("স্পিন পুরস্কার:", "Spin & Win:")}
                        </span>
                        <span className="truncate rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">
                          {orderDetails.spin_reward.reward_label}
                        </span>
                      </div>
                      <span className="shrink-0 font-medium text-amber-600">
                        {(orderDetails.spin_reward.discount_amount || 0) > 0
                          ? `-${formatPrice(orderDetails.spin_reward.discount_amount || 0)}`
                          : orderDetails.spin_reward.free_delivery
                            ? text("ফ্রি ডেলিভারি", "Free delivery")
                            : text("ফ্রি পণ্য", "Free item")}
                      </span>
                    </div>
                  )}

                  {/* A free product is given as a ৳0 line item, so name it
                      here rather than leaving the reward unexplained. */}
                  {orderDetails.spin_reward?.free_product_title && (
                    <p className="text-xs text-amber-700">
                      {text("বিনামূল্যে:", "Free:")}{" "}
                      {orderDetails.spin_reward.free_product_title}
                      {(orderDetails.spin_reward.free_product_quantity || 0) > 1
                        ? ` × ${orderDetails.spin_reward.free_product_quantity}`
                        : ""}
                    </p>
                  )}

                  {/* Total Discount */}
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="text-gray-900">
                      {text("মোট ছাড়:", "Total Discount:")}
                    </span>
                    <span className="text-green-600">
                      -
                      {formatPrice(
                        (orderDetails.coupon_discount_amount || 0) +
                          (orderDetails.offer_discount_amount || 0) +
                          (orderDetails.spin_reward?.discount_amount || 0),
                      )}
                    </span>
                  </div>

                  {/* Discounted Subtotal */}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 font-medium">
                      {text("ছাড়ের পর পণ্যের মোট:", "Discounted Subtotal:")}
                    </span>
                    <span className="font-medium text-gray-900">
                      {formatPrice(orderDetails.subtotal)}
                    </span>
                  </div>
                </div>
              )}

              {/* Delivery Charge */}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {text("ডেলিভারি চার্জ:", "Delivery Charge:")}
                </span>
                <span className="font-medium text-gray-900">
                  {formatPrice(orderDetails.delivery_charge)}
                </span>
              </div>

              <Separator />

              {/* Total */}
              <div className="flex justify-between text-lg font-semibold">
                <span className="text-gray-900">
                  {text("সর্বমোট:", "Total:")}
                </span>
                <span className="text-blue-600">
                  {formatPrice(orderDetails.total)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Earned Offers Dialog */}
        <Dialog open={showOffersDialog} onOpenChange={handleDialogOpenChange}>
          <DialogContent className="w-[95vw] max-w-lg max-h-[80vh] sm:max-h-[85vh] overflow-y-auto p-3 sm:p-6">
            <DialogHeader className="pb-2 sm:pb-3">
              <div className="flex items-start justify-between gap-2 overflow-hidden">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <DialogTitle className="text-base sm:text-lg leading-tight break-words">
                      {text(
                        "🎉 আপনার জন্য বিশেষ অফার!",
                        "🎉 A Special Offer for You!",
                      )}
                    </DialogTitle>
                    {timeLeft && (
                      <DialogDescription className="flex items-center gap-1 text-orange-600 font-medium text-xs sm:text-sm mt-0.5">
                        <Clock className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                        <span className="truncate">
                          {text("মেয়াদ শেষ হবে:", "Expires:")}{" "}
                          {formatTimeLeft(timeLeft)}
                        </span>
                      </DialogDescription>
                    )}
                    {!timeLeft && earnedOffers.some((o) => !o.validity) && (
                      <DialogDescription className="text-orange-600 font-medium text-xs sm:text-sm mt-0.5">
                        {text(
                          "অফারটি শুধু এই সেশনের জন্য!",
                          "This offer is valid for this session only!",
                        )}
                      </DialogDescription>
                    )}
                  </div>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-3 mt-2 sm:mt-3 overflow-hidden">
              {earnedOffers.map((offer, offerIndex) => (
                <div
                  key={offerIndex}
                  className="border border-purple-200 rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 overflow-hidden"
                >
                  {/* Offer Image - Full width banner */}
                  {offer.offer_image && (
                    <div className="w-full h-32 sm:h-40 relative">
                      <img
                        src={getFullUrl(offer.offer_image)}
                        alt={offer.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                    </div>
                  )}

                  {/* Offer Header - Compact */}
                  <div
                    className={`p-2.5 sm:p-3 ${offer.offer_image ? "" : "bg-gradient-to-br from-purple-50 to-pink-50"}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2 sm:mb-3 overflow-hidden">
                      <div className="flex-1 min-w-0 overflow-hidden">
                        <h3 className="font-semibold text-sm sm:text-base text-purple-900 leading-tight line-clamp-2 break-words">
                          {offer.title}
                        </h3>
                        {offer.description && (
                          <div className="mt-0.5">
                            <p
                              className={`text-[11px] sm:text-xs text-purple-700 break-words ${expandedDescriptions.has(offerIndex) ? "" : "line-clamp-1"}`}
                            >
                              {offer.description}
                            </p>
                            {offer.description.length > 50 && (
                              <button
                                onClick={() => toggleDescription(offerIndex)}
                                className="text-[10px] sm:text-xs text-purple-500 hover:text-purple-700 font-medium mt-0.5 flex-shrink-0"
                              >
                                {expandedDescriptions.has(offerIndex)
                                  ? text("কম দেখুন", "Show less")
                                  : text("আরও দেখুন", "See more")}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 py-0.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                        {offer.offer_type === "percentage"
                          ? `${offer.value}%`
                          : offer.offer_type === "free_delivery"
                            ? text("ফ্রি ডেলিভারি", "Free Delivery")
                            : `${formatPrice(offer.value || 0)} off`}
                      </Badge>
                    </div>

                    {/* Offer Products - Compact list */}
                    <div className="space-y-1.5 sm:space-y-2">
                      <p className="text-xs sm:text-sm font-medium text-gray-600">
                        {text("যেসব পণ্যে প্রযোজ্য:", "Apply on:")}
                      </p>
                      <div className="space-y-1.5 overflow-hidden">
                        {offer.products.slice(0, 3).map((product) => (
                          <div
                            key={product._id}
                            className="flex items-center gap-2 p-1.5 sm:p-2 bg-white rounded-md border border-transparent hover:border-purple-300 hover:shadow-sm transition-all overflow-hidden"
                          >
                            {/* Product Image - Smaller */}
                            <Link
                              href={`/products/${product.slug}`}
                              onClick={handleCloseDialog}
                              className="flex-shrink-0"
                            >
                              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded overflow-hidden hover:opacity-80 transition-opacity">
                                {product.images && product.images[0] ? (
                                  <img
                                    src={getFullUrl(product.images[0])}
                                    alt={product.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                    <Gift className="w-4 h-4 text-gray-400" />
                                  </div>
                                )}
                              </div>
                            </Link>

                            {/* Product Details - Compact */}
                            <div className="flex-1 min-w-0 overflow-hidden">
                              <Link
                                href={`/products/${product.slug}`}
                                onClick={handleCloseDialog}
                                className="block"
                              >
                                <h4 className="font-medium text-xs sm:text-sm leading-tight line-clamp-2 break-words hover:text-purple-600 transition-colors">
                                  {product.title}
                                </h4>
                              </Link>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-xs sm:text-sm font-semibold text-purple-600 truncate">
                                  {formatPrice(
                                    product.special_price ||
                                      product.regular_price,
                                  )}
                                </span>
                                {product.special_price &&
                                  product.special_price <
                                    product.regular_price && (
                                    <span className="text-[10px] sm:text-xs text-gray-400 line-through flex-shrink-0">
                                      {formatPrice(product.regular_price)}
                                    </span>
                                  )}
                              </div>
                            </div>

                            {/* Order Now Button */}
                            <Button
                              size="sm"
                              className="h-7 px-2 sm:px-3 text-[10px] sm:text-xs bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 flex-shrink-0"
                              onClick={() => {
                                setQuickOrderProduct({
                                  product,
                                  offer: offer,
                                });
                                setShowQuickOrderDialog(true);
                              }}
                            >
                              {text("অর্ডার করুন", "Order")}
                            </Button>
                          </div>
                        ))}
                        {offer.products.length > 3 && (
                          <p className="text-xs text-purple-600 text-center py-1">
                            {text("আরও", "More")} {offer.products.length - 3}
                            {text("টি পণ্য", " products")}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Validity Info - Compact */}
                    {offer.validity && (
                      <div className="mt-2 pt-2 border-t border-purple-200">
                        <div className="flex items-center gap-1 text-xs text-orange-600">
                          <Clock className="w-3 h-3" />
                          <span className="font-medium">
                            {text("মেয়াদ:", "Valid:")} {offer.validity}{" "}
                            {text("ঘণ্টা", "hours")}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* CTA - Compact footer */}
            <div className="mt-3 pt-3 border-t border-gray-200">
              <p className="text-xs text-gray-500 mb-2 text-center hidden sm:block">
                {text(
                  "অফারটি নিতে পছন্দের পণ্যে ক্লিক করুন",
                  "Click a product to use this offer",
                )}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCloseDialog}
                  className="flex-1 h-8 sm:h-9 text-xs sm:text-sm min-w-0"
                >
                  {text("বন্ধ করুন", "Close")}
                </Button>
                <Button
                  size="sm"
                  className="flex-1 h-8 sm:h-9 text-xs sm:text-sm bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 min-w-0 whitespace-normal"
                  onClick={handleCloseDialog}
                >
                  {text("কেনাকাটা চালিয়ে যান", "Continue Shopping")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Next Steps Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-900">
              <Calendar className="w-5 h-5" />
              {text("এরপর কী হবে?", "What's Next?")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-blue-600">1</span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">
                    {text("অর্ডার কনফার্মেশন", "Order Confirmation")}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {text(
                      "আপনার অর্ডারের তথ্য যাচাই করতে ২-৪ ঘণ্টার মধ্যে একটি ফোন কল আসতে পারে।",
                      "You may receive a call within 2-4 hours to verify your order details.",
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-blue-600">2</span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">
                    {text("প্রস্তুতকরণ", "Processing")}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {text(
                      "কনফার্ম হওয়ার পর আপনার অর্ডারটি ডেলিভারির জন্য প্রস্তুত করা হবে।",
                      "Once confirmed, your order will be prepared for delivery.",
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-blue-600">3</span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">
                    {text("ডেলিভারি", "Delivery")}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {text(
                      "সাধারণত ২-৫ কর্মদিবসের মধ্যে আপনার ঠিকানায় অর্ডার পৌঁছে দেওয়া হবে।",
                      "Your order will usually be delivered within 2-5 business days.",
                    )}
                  </p>
                </div>
              </div>
              {orderDetails.payment_method === "cod" && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {text("পেমেন্ট", "Payment")}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {text("অর্ডার হাতে পেয়ে নগদ", "Pay")}{" "}
                      {formatPrice(orderDetails.total)}{" "}
                      {text(
                        "পরিশোধ করুন।",
                        "in cash when you receive your order.",
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              <Home className="w-4 h-4 " />
              {text("কেনাকাটা চালিয়ে যান", "Continue Shopping")}
            </Button>
          </Link>
          <Link href="/track-my-order">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              <FaTruck className="w-4 h-4 " />
              {text("অর্ডার ট্র্যাক করুন", "Track Order")}
            </Button>
          </Link>

          {/* <Button
            size="lg"
            className="w-full sm:w-auto"
            onClick={() => window.print()}
            variant="outline"
          >
            <FaPrint className="w-4 h-4 " />
            Print Order
          </Button> */}
        </div>

        {/* Contact Information */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 text-sm">
            {text(
              "অর্ডার নিয়ে কোনো প্রশ্ন আছে? আমাদের সাথে যোগাযোগ করুন—",
              "Have questions about your order? Contact us at",
            )}{" "}
            <Link href="/support" className="text-blue-600 hover:underline">
              {text("সাপোর্ট", "support")}
            </Link>
          </p>
        </div>
      </div>

      {/* Quick Order Dialog for Offer Products */}
      {quickOrderProduct && orderDetails && (
        <QuickOrderDialog
          open={showQuickOrderDialog}
          onOpenChange={setShowQuickOrderDialog}
          product={quickOrderProduct.product}
          offer={quickOrderProduct.offer}
          customerInfo={{
            name: orderDetails.name || "",
            phone: orderDetails.phone || "",
            address: orderDetails.address || "",
            district: orderDetails.district || "",
            thana: orderDetails.thana || "",
          }}
          sourceOrderId={orderId || ""}
          onOrderSuccess={(newOrderId) => {
            // Redirect to the new order success page
            window.location.href = `/order/success?order_id=${newOrderId}`;
          }}
        />
      )}
    </div>
  );
}
