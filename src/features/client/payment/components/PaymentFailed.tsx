"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  XCircle,
  AlertCircle,
  Phone,
  CreditCard,
  Home,
  MessageCircle,
} from "lucide-react";
import Link from "next/link";

// Helper function for price formatting
const formatPrice = (price: number | undefined | null) => {
  if (price == null) return "৳0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
  }).format(price);
};

// Helper function to format date
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Helper function to get reason message
const getReasonMessage = (reason: string | null) => {
  const reasonMap: Record<string, string> = {
    cancel: "Payment was cancelled",
    failure: "Payment failed",
    execution_failed: "Payment execution failed",
    gateway_config_error: "Payment gateway configuration error",
    invalid_callback: "Invalid payment callback",
    server_error: "Server error occurred",
  };
  return reason ? reasonMap[reason] || "Payment failed" : "Payment failed";
};

interface OrderDetails {
  _id: string;
  invoice_id?: string;
  name?: string;
  phone?: string;
  address?: string;
  district?: string;
  delivery_location?: "inside_dhaka" | "outside_dhaka";
  payment_method?: {
    _id: string;
    title: string;
    type: string;
  };
  payment_status?: string;
  order_status?: string;
  subtotal: number;
  shipping_charge: number;
  grand_total: number;
  advance_payment: number;
  due_amount: number;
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
    subtotal: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export function PaymentFailed() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");
  const reason = searchParams.get("reason");

  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [_error, setError] = useState<string | null>(null);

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
        console.error("Error fetching order:", err);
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Failed Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Payment Failed
          </h1>
          <p className="text-gray-600 text-lg">{getReasonMessage(reason)}</p>
        </div>

        {/* Alert Card */}
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900 mb-1">
                  What happened?
                </h3>
                <p className="text-red-700 text-sm mb-3">
                  Your payment could not be processed. Your order has been saved
                  but the payment was not completed.
                </p>
                <p className="text-red-700 text-sm">
                  {orderId ? (
                    <>
                      Order ID:{" "}
                      <span className="font-mono font-semibold">{orderId}</span>
                    </>
                  ) : (
                    "No order ID available"
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Details Card - Only show if we have order details */}
        {orderDetails && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Order Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Order ID</p>
                  <p className="font-semibold font-mono">
                    {orderDetails.invoice_id || orderDetails._id}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Order Date</p>
                  <p className="font-semibold">
                    {formatDate(orderDetails.createdAt)}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Customer Info */}
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Customer Information
                </h3>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="text-gray-600">Name:</span>{" "}
                    <span className="font-medium">
                      {orderDetails.name || "N/A"}
                    </span>
                  </p>
                  <p>
                    <span className="text-gray-600">Phone:</span>{" "}
                    <span className="font-medium">
                      {orderDetails.phone || "N/A"}
                    </span>
                  </p>
                  <p className="flex items-start gap-1">
                    <span className="text-gray-600 flex-shrink-0">
                      Address:
                    </span>{" "}
                    <span className="font-medium">
                      {orderDetails.address || "N/A"}
                    </span>
                  </p>
                  <p>
                    <span className="text-gray-600">District:</span>{" "}
                    <span className="font-medium">
                      {orderDetails.district || "N/A"}
                    </span>
                  </p>
                </div>
              </div>

              <Separator />

              {/* Order Items */}
              {orderDetails.items && orderDetails.items.length > 0 && (
                <>
                  <div>
                    <h3 className="font-semibold mb-3">Order Items</h3>
                    <div className="space-y-3">
                      {orderDetails.items.map((item, index) => (
                        <div
                          key={index}
                          className="flex gap-3 p-3 bg-gray-50 rounded-lg"
                        >
                          {item.product_variant_id?.product_id?.images?.[0] && (
                            <img
                              src={item.product_variant_id.product_id.images[0]}
                              alt={item.product_variant_id.product_id.title}
                              className="w-16 h-16 object-cover rounded"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">
                              {item.product_variant_id?.product_id?.title ||
                                "Product"}
                            </h4>
                            <p className="text-xs text-gray-600">
                              SKU: {item.product_variant_id?.SKU || "N/A"}
                            </p>
                            <p className="text-sm mt-1">
                              {formatPrice(item.unit_price)} × {item.quantity}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              {formatPrice(
                                item.subtotal || item.unit_price * item.quantity
                              )}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />
                </>
              )}

              {/* Price Summary */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">
                    {formatPrice(orderDetails.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping Charge:</span>
                  <span className="font-medium">
                    {formatPrice(orderDetails.shipping_charge)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span className="text-red-600">
                    {formatPrice(orderDetails.grand_total)}
                  </span>
                </div>
                {orderDetails.advance_payment > 0 && (
                  <>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Advance Payment (Failed):</span>
                      <span>{formatPrice(orderDetails.advance_payment)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-red-600">
                      <span>Amount Due:</span>
                      <span>
                        {formatPrice(
                          orderDetails.due_amount || orderDetails.grand_total
                        )}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <Button className="flex-1" variant="default" size="lg" asChild>
            <Link href="/">
              <Home className="w-4 h-4 mr-2" />
              Go to Homepage
            </Link>
          </Button>
        </div>

        {/* Help Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Need Help?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              If you continue to experience issues with your payment, please
              contact our customer support team.
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="font-semibold text-blue-900 mb-1">Call Us</p>
                <p className="text-blue-700">+880 1XXX-XXXXXX</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="font-semibold text-blue-900 mb-1">Email Us</p>
                <p className="text-blue-700">support@holygift.com</p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h4 className="font-semibold text-amber-900 mb-2">
                Common Payment Issues:
              </h4>
              <ul className="text-sm text-amber-800 space-y-1 list-disc list-inside">
                <li>Insufficient balance in your account</li>
                <li>Incorrect payment credentials</li>
                <li>Network connectivity issues</li>
                <li>Payment gateway timeout</li>
                <li>Bank server issues</li>
              </ul>
            </div>

            {orderDetails && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-green-900 mb-2">
                  Alternative Payment Options:
                </h4>
                <p className="text-sm text-green-800 mb-3">
                  Your order has been saved. You can complete the payment later
                  by:
                </p>
                <ul className="text-sm text-green-800 space-y-1 list-disc list-inside">
                  <li>Trying a different payment method</li>
                  <li>Choosing Cash on Delivery (if available)</li>
                  <li>Contacting our support team for manual payment</li>
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
