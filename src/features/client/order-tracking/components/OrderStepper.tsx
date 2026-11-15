"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  Clock,
  Calendar,
  MapPin,
  Truck,
  Package2,
  Package,
} from "lucide-react";
import { OrderStep } from "../utils/orderStatusMapping";
import { formatCurrency } from "@/utils/formatCurrency";
import { steadfastTrackingUrl } from "@/lib/delivery/steadfastTracking";

interface OrderStepperProps {
  steps: OrderStep[];
  order: {
    _id: string;
    reference_no: string;
    invoice_id: string;
    grand_total: number;
    shipping_address: string;
    district?: string;
    courier?: string;
    courier_inv_id?: string;
    steadfast_tracking_code?: string;
    steadfast_tracking_link?: string;
    created_at: string;
    customer: {
      name: string;
      phone: string;
    };
    items?: Array<{
      quantity: number;
      product_variant_id?: {
        SKU?: string;
        regular_price?: number;
        special_price?: number;
        product_id?: {
          title?: string;
        };
      };
    }>;
  };
}

export function OrderStepper({ steps, order }: OrderStepperProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="bg-white rounded-lg  border border-gray-100 overflow-hidden">
      {/* Enhanced Order Header */}
      <div className="bg-gradient-to-b from-emerald-600  to-emerald-500 text-white p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Package2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl lg:text-xl font-semibold">
                  Order #
                  {order.reference_no ||
                    order.invoice_id ||
                    order._id.slice(-8)}
                </h2>
                <p className="text-blue-100 text-sm">
                  Order Tracking Information
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <div className="p-1 bg-white/20 rounded">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-blue-100 text-xs uppercase tracking-wide">
                    Customer
                  </p>
                  <p className="font-medium">{order.customer.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1 bg-white/20 rounded">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-blue-100 text-xs uppercase tracking-wide">
                    Phone
                  </p>
                  <p className="font-medium">{order.customer.phone}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1 bg-white/20 rounded">
                  <Package2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-blue-100 text-xs uppercase tracking-wide">
                    Total
                  </p>
                  <p className="font-semibold text-lg">
                    {formatCurrency(order.grand_total)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center lg:text-right bg-white/10 backdrop-blur-sm rounded-xl p-4">
            <p className="text-blue-100 text-sm uppercase tracking-wide mb-1">
              Order Date
            </p>
            <p className="font-medium text-md">
              {formatDate(order.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Responsive Stepper */}
      <div className="p-8">
        {/* Desktop/Laptop Horizontal Stepper */}
        <div className="hidden lg:block">
          <div className="relative">
            {/* Progress Line */}
            <div className="absolute top-12 left-0 w-full h-1 bg-gray-200 rounded-full">
              <motion.div
                className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
                initial={{ width: 0 }}
                animate={{
                  width: `${
                    (steps.filter((s) => s.isCompleted).length / steps.length) *
                    100
                  }%`,
                }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
              />
            </div>

            {/* Steps */}
            <div className="relative flex justify-between">
              {steps.map((step, index) => {
                const IconComponent = step.icon;

                return (
                  <motion.div
                    key={step.key}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.15, duration: 0.6 }}
                    className="flex flex-col items-center text-center max-w-xs"
                  >
                    {/* Step Circle */}
                    <motion.div
                      className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center border-4 shadow-lg transition-all duration-300 ${
                        step.isCompleted
                          ? "bg-gradient-to-br from-green-500 to-emerald-600 border-green-400 shadow-green-200"
                          : step.isActive
                          ? `bg-gradient-to-br ${step.bgColor} border-blue-400 shadow-blue-200 ${step.color}`
                          : "bg-white border-gray-300 shadow-gray-100"
                      }`}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{
                        delay: index * 0.15 + 0.3,
                        duration: 0.4,
                        type: "spring",
                      }}
                      whileHover={{ scale: 1.05 }}
                    >
                      {step.isCompleted ? (
                        <motion.div
                          initial={{ scale: 0, rotate: -180 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{
                            delay: index * 0.15 + 0.6,
                            duration: 0.5,
                          }}
                        >
                          <Check className="w-10 h-10 text-white" />
                        </motion.div>
                      ) : (
                        <IconComponent
                          className={`w-8 h-8 ${
                            step.isActive ? "text-white" : "text-gray-400"
                          }`}
                        />
                      )}

                      {/* Pulse Animation for Active Step */}
                      {step.isActive && !step.isCompleted && (
                        <motion.div
                          className="absolute inset-0 rounded-full border-4 border-blue-400"
                          animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.7, 0, 0.7],
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      )}
                    </motion.div>

                    {/* Step Content */}
                    <motion.div
                      className="mt-6 space-y-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.15 + 0.4, duration: 0.5 }}
                    >
                      <h3
                        className={`font-semibold text-lg ${
                          step.isActive
                            ? "text-blue-600"
                            : step.isCompleted
                            ? "text-green-600"
                            : "text-gray-500"
                        }`}
                      >
                        {step.label}
                      </h3>
                      <p className="text-gray-600 text-xs leading-relaxed px-2">
                        {step.description}
                      </p>
                      {step.completedAt && (
                        <motion.p
                          className="text-xs text-gray-500 font-medium"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.5 }}
                        >
                          ✓ {formatDate(step.completedAt)}
                        </motion.p>
                      )}
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile/Tablet Vertical Stepper */}
        <div className="block lg:hidden">
          <div className="relative">
            {steps.map((step, index) => {
              const IconComponent = step.icon;
              const isLast = index === steps.length - 1;

              return (
                <motion.div
                  key={step.key}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.6 }}
                  className="relative flex items-start pb-10 last:pb-0"
                >
                  {/* Connecting Line */}
                  {!isLast && (
                    <div className="absolute left-8 top-16 w-1 h-20 bg-gray-200 rounded-full">
                      <motion.div
                        className={`w-full origin-top rounded-full ${
                          step.isCompleted
                            ? "bg-gradient-to-b from-green-500 to-emerald-500"
                            : "bg-gray-200"
                        }`}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: step.isCompleted ? 1 : 0 }}
                        transition={{ delay: (index + 1) * 0.1, duration: 0.8 }}
                        style={{ height: "100%" }}
                      />
                    </div>
                  )}

                  {/* Step Icon */}
                  <motion.div
                    className={`relative z-10 flex-shrink-0 w-16 h-16 rounded-full flex items-center justify-center border-4 shadow-lg ${
                      step.isCompleted
                        ? "bg-gradient-to-br from-green-500 to-emerald-600 border-green-400 shadow-green-200"
                        : step.isActive
                        ? `bg-gradient-to-br ${step.bgColor} border-blue-400 shadow-blue-200 ${step.color}`
                        : "bg-white border-gray-300 shadow-gray-100"
                    }`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{
                      delay: index * 0.1 + 0.2,
                      duration: 0.4,
                      type: "spring",
                    }}
                  >
                    {step.isCompleted ? (
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ delay: index * 0.1 + 0.4, duration: 0.4 }}
                      >
                        <Check className="w-7 h-7 text-white" />
                      </motion.div>
                    ) : (
                      <IconComponent
                        className={`w-6 h-6 ${
                          step.isActive ? "text-white" : "text-gray-400"
                        }`}
                      />
                    )}

                    {/* Pulse Animation for Active Step */}
                    {step.isActive && !step.isCompleted && (
                      <motion.div
                        className="absolute inset-0 rounded-full border-4 border-blue-400"
                        animate={{ scale: [1, 1.3, 1], opacity: [0.7, 0, 0.7] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                  </motion.div>

                  {/* Step Content */}
                  <div className="ml-6 flex-1 min-w-0">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.1 + 0.3, duration: 0.5 }}
                      className="bg-gray-50 rounded-2xl p-4 border border-gray-100"
                    >
                      <h3
                        className={`font-bold text-lg mb-2 ${
                          step.isActive
                            ? "text-blue-600"
                            : step.isCompleted
                            ? "text-green-600"
                            : "text-gray-500"
                        }`}
                      >
                        {step.label}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {step.description}
                      </p>
                      {step.completedAt && (
                        <motion.p
                          className="text-xs text-gray-500 mt-3 font-medium flex items-center gap-1"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.5 }}
                        >
                          <Check className="w-3 h-3 text-green-500" />
                          {formatDate(step.completedAt)}
                        </motion.p>
                      )}
                    </motion.div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Enhanced Order Details Footer */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-6 border-t border-gray-200">
        <div
          className={`grid grid-cols-1 gap-8 ${
            order.items && order.items.length > 0
              ? "lg:grid-cols-3"
              : order.courier_inv_id ||
                order.steadfast_tracking_code ||
                order.courier
              ? "lg:grid-cols-2"
              : "lg:grid-cols-1"
          }`}
        >
          {/* Order Items */}
          {order.items && order.items.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-2 mb-3">
                <Package className="w-5 h-5 text-blue-600" />
                <h4 className="font-medium text-gray-800 text-lg">
                  Order Items ({order.items.length})
                </h4>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-200  space-y-3 max-h-60 overflow-y-auto">
                {order.items.map((item, index) => {
                  const variant = item.product_variant_id;
                  const product = variant?.product_id;
                  const price =
                    variant?.special_price || variant?.regular_price || 0;

                  return (
                    <div
                      key={index}
                      className="flex justify-between items-start border-b border-gray-100 pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-gray-800 text-sm">
                          {product?.title || "Product"}
                        </p>
                        {variant?.SKU && (
                          <p className="text-xs text-gray-500">
                            SKU: {variant.SKU}
                          </p>
                        )}
                        <p className="text-xs text-gray-600">
                          Qty: {item.quantity} × ৳{price.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-800">
                          ৳{(item.quantity * price).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Delivery Address */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-5 h-5 text-blue-600" />
              <h4 className="font-medium text-gray-800 text-lg">
                Delivery Address
              </h4>
            </div>
            <div className="bg-white rounded-xl p-4  border border-gray-200">
              <p className="text-gray-700 leading-relaxed">
                {order.shipping_address}
                {order.district && `, ${order.district}`}
              </p>
            </div>
          </motion.div>

          {/* Tracking Information */}
          {(order.courier_inv_id ||
            order.steadfast_tracking_code ||
            order.courier) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-3 h-f"
            >
              <div className="flex items-center gap-2 mb-3">
                <Truck className="w-5 h-5 text-blue-600" />
                <h4 className="font-medium text-gray-800 text-lg">
                  Tracking Information
                </h4>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-200  space-y-3">
                {order.courier && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Courier Partner:</span>
                    <span className="font-semibold text-gray-800 capitalize">
                      {order.courier}
                    </span>
                  </div>
                )}
                {order.courier_inv_id && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Tracking ID:</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                      {order.courier_inv_id}
                    </span>
                  </div>
                )}
                {order.steadfast_tracking_code && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Steadfast Code:</span>
                      <span className="font-mono font-semibold text-purple-600 bg-purple-50 px-2 py-1 rounded">
                        {order.steadfast_tracking_code}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                      <div className="flex items-center gap-1">
                        <span className="font-medium text-gray-600">
                          Track Online:
                        </span>
                        <Link
                          href={steadfastTrackingUrl(order) ?? ""}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 hover:underline font-mono text-xs bg-blue-50 px-2 py-1 rounded transition-colors duration-200"
                        >
                          {order.steadfast_tracking_code}
                        </Link>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Click to track your order on Steadfast website
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
