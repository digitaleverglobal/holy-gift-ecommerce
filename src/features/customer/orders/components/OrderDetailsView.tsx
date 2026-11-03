"use client";

import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  Calendar,
  Truck,
  Phone,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { format } from "date-fns";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";
import { OrderStatusTimeline } from "./OrderStatusTimeline";

interface OrderDetailsViewProps {
  order: any;
  items: any[];
  // This site's contact from Site Configuration (see getSiteSettings)
  supportPhone: string;
  supportEmail: string;
}

// Helper function to get product image from variant
const getProductImage = (item: any): string => {
  const variant = item.product_variant_id;

  if (!variant) return "/placeholder.svg";

  // Try variant-specific images
  if (
    variant.image_url &&
    Array.isArray(variant.image_url) &&
    variant.image_url.length > 0
  ) {
    return variant.image_url[0];
  }

  // Try product images
  if (
    variant.product?.images &&
    Array.isArray(variant.product.images) &&
    variant.product.images.length > 0
  ) {
    return variant.product.images[0];
  }

  return "/placeholder.svg";
};

// Helper function to get product name
const getProductName = (item: any): string => {
  const variant = item.product_variant_id;

  if (!variant) return "Product";

  return (
    variant.product?.title ||
    variant.product_name ||
    `Product ${variant.SKU || ""}`
  );
};

const getStatusColor = (status: string) => {
  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    processing: "bg-blue-100 text-blue-800 border-blue-200",
    confirmed: "bg-cyan-100 text-cyan-800 border-cyan-200",
    in_courier: "bg-purple-100 text-purple-800 border-purple-200",
    delivered: "bg-green-100 text-green-800 border-green-200",
    completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
    cancelled: "bg-red-100 text-red-800 border-red-200",
    returned: "bg-orange-100 text-orange-800 border-orange-200",
    hold: "bg-gray-100 text-gray-800 border-gray-200",
  };
  return statusColors[status] || "bg-gray-100 text-gray-800 border-gray-200";
};

const getPaymentStatusColor = (status: string) => {
  const statusColors: Record<string, string> = {
    paid: "bg-green-100 text-green-800",
    unpaid: "bg-red-100 text-red-800",
    partial: "bg-orange-100 text-orange-800",
  };
  return statusColors[status] || "bg-gray-100 text-gray-800";
};

export function OrderDetailsView({
  order,
  items,
  supportPhone,
  supportEmail,
}: OrderDetailsViewProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className=" mx-auto px-4 py-4 space-y-5">
        {/* Header */}
        <div>
          <Link href="/customer/dashboard/orders">
            <Button
              variant="ghost"
              size="sm"
              className="mb-4 -ml-2 hover:bg-gray-100"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Orders
            </Button>
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Order #{order.invoice_id || "N/A"}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Placed on{" "}
                {format(
                  new Date(order.createdAt),
                  "MMMM dd, yyyy 'at' hh:mm a",
                )}
              </p>
            </div>
            <div
              className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold border ${getStatusColor(
                order.order_status,
              )}`}
            >
              {order.order_status.replace(/_/g, " ").toUpperCase()}
            </div>
          </div>
        </div>

        {/* Two Column Layout for larger screens */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-5">
            {/* Order Tracking Timeline */}
            <OrderStatusTimeline currentStatus={order.order_status} />

            {/* Order Items */}
            <Card className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4">
                Order Items ({items.length})
              </h2>
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="flex gap-3 sm:gap-4 pb-4 border-b last:border-b-0"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                      <Image
                        src={getFullUrl(getProductImage(item))}
                        alt={getProductName(item)}
                        width={80}
                        height={80}
                        className="object-cover w-full h-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 text-sm sm:text-base line-clamp-2">
                        {getProductName(item)}
                      </h3>
                      {item.product_variant_id?.SKU && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          SKU: {item.product_variant_id.SKU}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1.5 text-xs sm:text-sm text-gray-600">
                        <span>Qty: {item.quantity}</span>
                        <span className="text-gray-300">×</span>
                        <span>৳{item.unit_price.toLocaleString()}</span>
                      </div>
                      {item.discount_amount > 0 && (
                        <p className="text-xs text-green-600 mt-1">
                          Discount: -৳{item.discount_amount.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-semibold text-gray-900 text-sm sm:text-base">
                        ৳{item.grand_total.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Delivery Address */}
            <Card className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Delivery Address
              </h2>
              <div className="space-y-3">
                {order.shipping_address && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Address</p>
                    <p className="text-sm font-medium text-gray-900">
                      {order.shipping_address}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {order.district && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">District</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {order.district}
                      </p>
                    </div>
                  )}
                  {order.thana && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Thana</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {order.thana}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column - Summary & Info */}
          <div className="space-y-5">
            {/* Order Summary */}
            <Card className="p-5 bg-gradient-to-bl from-emerald-100 via-white to-white border-emerald-200">
              <h2 className="text-base font-semibold text-gray-900 ">
                Order Summary
              </h2>

              {/* Price Breakdown */}
              <div className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium text-gray-900">
                    ৳{order.subtotal.toLocaleString()}
                  </span>
                </div>
                {order.shipping_charge > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-medium text-gray-900">
                      ৳{order.shipping_charge.toLocaleString()}
                    </span>
                  </div>
                )}
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Discount</span>
                    <span className="font-medium text-green-600">
                      -৳{order.discount_amount.toLocaleString()}
                    </span>
                  </div>
                )}
                {order.coupon_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 text-xs">
                      Coupon ({order.coupon_code})
                    </span>
                    <span className="font-medium text-green-600">
                      -৳{order.coupon_amount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="pt-2.5 border-t">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-900">Total</span>
                    <span className="text-xl font-bold text-emerald-600">
                      ৳{order.grand_total.toLocaleString()}
                    </span>
                  </div>
                </div>
                {order.paid_amount > 0 && (
                  <div className="flex justify-between text-sm pt-2 border-t">
                    <span className="text-gray-600">Paid</span>
                    <span className="font-medium text-green-600">
                      ৳{order.paid_amount.toLocaleString()}
                    </span>
                  </div>
                )}
                {order.due_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Due</span>
                    <span className="font-medium text-red-600">
                      ৳{order.due_amount.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </Card>

            {/* Payment & Shipping Info */}
            <Card className="p-5">
              <h2 className="text-base font-semibold text-gray-900  flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-600" />
                Order Information
              </h2>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Payment Status</p>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${getPaymentStatusColor(
                      order.payment_status,
                    )}`}
                  >
                    <CreditCard className="w-3 h-3" />
                    {order.payment_status.toUpperCase()}
                  </span>
                </div>
                {order.transaction_id && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Transaction ID</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {order.transaction_id}
                    </p>
                  </div>
                )}
                {order.order_type && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Order Type</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {order.order_type.toUpperCase()}
                    </p>
                  </div>
                )}
                {order.courier && order.courier !== "others" && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <Truck className="w-3 h-3" />
                      Courier
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {order.courier.toUpperCase()}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Contact Support */}
            <Card className="p-5 bg-emerald-50 border-emerald-200">
              <h3 className="font-semibold text-gray-900 text-sm ">
                Need Help?
              </h3>
              <p className="text-xs text-gray-600 ">
                If you have questions about your order, contact us.
              </p>
              <div className="flex flex-col gap-2">
                <a
                  href={`tel:${supportPhone.replace(/[^\d+]/g, "")}`}
                  className="w-full"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full bg-white hover:bg-emerald-50 text-xs"
                  >
                    <Phone className="w-3.5 h-3.5 mr-2" />
                    Call Support
                  </Button>
                </a>
                <a href={`mailto:${supportEmail}`} className="w-full">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full bg-white hover:bg-emerald-50 text-xs"
                  >
                    <Mail className="w-3.5 h-3.5 mr-2" />
                    Email Us
                  </Button>
                </a>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
