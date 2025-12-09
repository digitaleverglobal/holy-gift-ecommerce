"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle,
  Package,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Truck,
  Home,
} from "lucide-react";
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

// Helper function for price formatting
const formatPrice = (price: number | undefined | null) => {
  if (price == null) return "৳0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
  }).format(price);
};

// Helper function to format date
const formatDate = (dateString: string | undefined) => {
  if (!dateString) return "N/A";

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "N/A";

    return date.toLocaleDateString("en-US", {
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
  // Coupon fields
  coupon_id?: string;
  coupon_code?: string;
  coupon_discount_type?: "percentage" | "amount";
  coupon_discount_amount?: number;
  coupon_amount?: number;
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
  }>;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export function OrderSuccess() {
  const searchParams = useSearchParams();
  const orderId = searchParams?.get("order_id");

  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            json?.error?.message || "Failed to fetch order details"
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
          <p className="text-gray-600">Loading your order details...</p>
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
            Order Not Found
          </h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link href="/">
            <Button>
              <Home className="w-4 h-4 mr-2" />
              Go to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-semibold text-[#333333] mb-2">
            Order Placed Successfully!
          </h1>
          <p className="text-gray-600 text-lg">
            Thank you for your order. We've received your request and will
            process it shortly.
          </p>
        </div>

        {/* Order Summary Card */}
        <Card className="mb-6">
          <CardHeader className=" border-b">
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <Package className="w-5 h-5" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  Order Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order Number:</span>
                    <span className="font-medium text-gray-900">
                      #
                      {orderDetails.invoice_id ||
                        orderDetails.reference_no ||
                        orderDetails._id}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order Date:</span>
                    <span className="font-medium text-gray-900">
                      {formatDate(
                        orderDetails.createdAt || orderDetails.created_at
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status:</span>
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
                  Delivery Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div>
                      <span className="text-gray-600">Contact:</span>
                      <span className="font-medium text-gray-900 ml-1">
                        {orderDetails.name || "Not provided"}
                      </span>
                      <br />
                      <span className="text-gray-600">
                        {orderDetails.phone
                          ? `+88${orderDetails.phone}`
                          : "Phone not provided"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div className="w-full">
                      <span className="text-gray-600">Address:</span>
                      <span className="font-medium text-gray-900 ml-1">
                        {orderDetails.address || "Not provided"}
                      </span>
                      {(orderDetails.district || orderDetails.thana) && (
                        <div className="mt-1 space-y-0.5">
                          {orderDetails.district && (
                            <div>
                              <span className="text-gray-600">District: </span>
                              <span className="font-medium text-gray-900">
                                {orderDetails.district}
                              </span>
                            </div>
                          )}
                          {orderDetails.thana && (
                            <div>
                              <span className="text-gray-600">Thana: </span>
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
                      <span className="text-gray-600">Delivery Zone:</span>
                      <span className="font-medium text-gray-900 ml-1 capitalize">
                        {orderDetails.delivery_location?.replace("_", " ") ||
                          "Not specified"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Separator className="my-6" />

            {/* Order Items */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-4">Order Items</h3>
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
                              item.product_variant_id.product_id.images?.[0]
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
                          SKU: {item.product_variant_id.SKU}
                        </p>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">
                            Quantity: {item.quantity}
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
                    <p>No items found for this order</p>
                  </div>
                )}
              </div>
            </div>

            <Separator className="my-6" />

            {/* Price Breakdown */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium text-gray-900">
                  {formatPrice(orderDetails.subtotal)}
                </span>
              </div>

              {/* Coupon Section */}
              {orderDetails.coupon_code &&
                orderDetails.coupon_discount_amount &&
                orderDetails.coupon_discount_amount > 0 && (
                  <div className="space-y-2 py-2 border-t border-b border-gray-100">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2">
                        <span className="text-green-600 font-medium">
                          Coupon Applied:
                        </span>
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded font-medium">
                          {orderDetails.coupon_code}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-green-600">
                        Discount (
                        {orderDetails.coupon_discount_type === "percentage"
                          ? "%"
                          : "Amount"}
                        ):
                      </span>
                      <span className="font-medium text-green-600">
                        -{formatPrice(orderDetails.coupon_discount_amount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-green-600 font-medium">
                        Discounted Subtotal:
                      </span>
                      <span className="font-medium text-green-600">
                        {formatPrice(
                          orderDetails.subtotal -
                            orderDetails.coupon_discount_amount
                        )}
                      </span>
                    </div>
                  </div>
                )}

              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Delivery Charge:</span>
                <span className="font-medium text-gray-900">
                  {formatPrice(orderDetails.delivery_charge)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span className="text-gray-900">Total:</span>
                <span className="text-blue-600">
                  {formatPrice(
                    orderDetails.coupon_discount_amount &&
                      orderDetails.coupon_discount_amount > 0
                      ? orderDetails.subtotal -
                          orderDetails.coupon_discount_amount +
                          orderDetails.delivery_charge
                      : orderDetails.total
                  )}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-900">
              <Calendar className="w-5 h-5" />
              What's Next?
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
                    Order Confirmation
                  </h4>
                  <p className="text-sm text-gray-600">
                    You will receive a confirmation call within 2-4 hours to
                    verify your order details.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-blue-600">2</span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Processing</h4>
                  <p className="text-sm text-gray-600">
                    Once confirmed, your order will be processed and prepared
                    for delivery.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-blue-600">3</span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Delivery</h4>
                  <p className="text-sm text-gray-600">
                    Your order will be delivered to your address within 2-5
                    business days.
                  </p>
                </div>
              </div>
              {orderDetails.payment_method === "cod" && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Payment</h4>
                    <p className="text-sm text-gray-600">
                      Pay {formatPrice(orderDetails.total)} in cash when you
                      receive your order.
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
              Continue Shopping
            </Button>
          </Link>
          <Link href="/track-my-order">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              <FaTruck className="w-4 h-4 " />
              Track Order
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
            Have questions about your order? Contact us at{" "}
            <Link href="/support" className="text-blue-600 hover:underline">
              support
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
