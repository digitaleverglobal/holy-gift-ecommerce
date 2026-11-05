"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Phone,
  Hash,
  Package,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { OrderStepper } from "../components/OrderStepper";
import { getOrderSteps } from "../utils/orderStatusMapping";
import { toast } from "sonner";
import { FaTruckFast } from "react-icons/fa6";
import { TruckButton } from "@/components/ui/TruckButton";

interface Order {
  _id: string;
  reference_no: string;
  invoice_id: string;
  order_status: string;
  order_status_label?: string;
  payment_status: string;
  grand_total: number;
  shipping_address: string;
  district?: string;
  created_at: string;
  updated_at: string;
  delivered_at?: string;
  completed_at?: string;
  cancelled_at?: string;
  courier?: string;
  courier_inv_id?: string;
  courier_status?: string;
  steadfast_consignment_id?: number;
  steadfast_tracking_code?: string;
  steadfast_tracking_link?: string;
  steadfast_status?: string;
  customer: {
    name: string;
    phone: string;
    email: string;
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
  items_count: number;
}

export default function TrackMyOrderPage() {
  const [searchType, setSearchType] = useState<"phone" | "order_number">(
    "phone",
  );
  const [searchValue, setSearchValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [searchPerformed, setSearchPerformed] = useState(false);

  const handleSearch = async () => {
    if (!searchValue.trim()) {
      toast.error("Please enter a search value");
      return;
    }

    setLoading(true);
    setSearchPerformed(true);

    try {
      const response = await fetch("/api/track-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          searchValue: searchValue.trim(),
          searchType,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setOrders(data.data);
        if (data.data.length === 1) {
          setSelectedOrder(data.data[0]);
        } else {
          setSelectedOrder(null);
        }
        toast.success(data.message);
      } else {
        setOrders([]);
        setSelectedOrder(null);
        toast.error(data.message);
      }
    } catch (error) {
      console.error("Track order error:", error);
      toast.error("Failed to track order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const selectOrder = (order: Order) => {
    setSelectedOrder(order);
  };

  const goBackToList = () => {
    setSelectedOrder(null);
  };

  return (
    <div className=" bg-[url('/bg1.jpg')]  bg-no-repeat bg-cover">
      <div className="bg-white/20 backdrop-blur-xs min-h-full">
        <div className="w-full md:max-w-5/6 mx-auto px-4 py-8 ">
          {/* Enhanced Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-5 flex gap-3 items-center"
          >
            <div className="flex justify-start ">
              <motion.div
                className="w-20 h-20 bg-gradient-to-r from-[#212222]/90  to-[#212222]/70 rounded-md flex items-center justify-center shadow-2xl"
                whileHover={{ scale: 1.05, rotate: 5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Package className="w-10 h-10 text-white" />
              </motion.div>
            </div>
            <div className="text-start">
              <h1 className="text-3xl  font-bold bg-gradient-to-r from-[#212222]/90  to-[#212222]/70 bg-clip-text text-transparent mb-1">
                Track Your Order
              </h1>
              <p className="text-gray-600 text-lg  mx-auto leading-relaxed">
                Monitor your order journey from placement to delivery with
                real-time updates
              </p>
            </div>
          </motion.div>

          {/* Enhanced Search Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-12"
          >
            <Card className=" border-0 bg-white/70 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="space-y-6">
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800 mb-1">
                      Search Your Order
                    </h2>
                    <p className="text-gray-600">
                      Enter your phone number to find all your orders
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 max-w-2xl mx-auto">
                    <div className="relative flex-1">
                      <motion.div
                        className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"
                        animate={{ scale: loading ? [1, 1.2, 1] : 1 }}
                        transition={{
                          duration: 1,
                          repeat: loading ? Infinity : 0,
                        }}
                      >
                        <Phone className="w-6 h-6" />
                      </motion.div>
                      <Input
                        type="tel"
                        placeholder="Enter your phone number (e.g., 01712345678)"
                        value={searchValue}
                        onChange={(e) => setSearchValue(e.target.value)}
                        onKeyPress={handleKeyPress}
                        className="pl-14 h-14 text-lg  focus-visible:!ring-0 focus-visible:!ring-transparent focus-visible:!border-gray-200 focus:!outline-none rounded-md border-2 border-gray-200 focus:border-blue-500 transition-all duration-300 bg-white/80"
                        disabled={loading}
                      />
                    </div>

                    {/* Use the new TruckButton component */}
                    <div className="flex justify-center sm:justify-start">
                      <TruckButton
                        defaultText="Search Orders"
                        successText="Found Orders!"
                        onClick={handleSearch}
                        disabled={loading || !searchValue.trim()}
                        className="h-14 min-w-[160px]"
                      />
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-sm text-gray-500 flex items-center justify-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      Secure and fast order lookup
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Enhanced Results Section */}
          <AnimatePresence mode="wait">
            {/* No results found */}
            {searchPerformed && orders.length === 0 && !loading && (
              <motion.div
                key="no-results"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.5 }}
                className="text-center py-16"
              >
                <motion.div
                  className="w-32 h-32 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <AlertCircle className="w-16 h-16 text-gray-400" />
                </motion.div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">
                  No Orders Found
                </h3>
                <p className="text-gray-600 mb-8 text-lg max-w-md mx-auto leading-relaxed">
                  We couldn't find any orders matching your search criteria.
                  Please verify your phone number and try again.
                </p>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchValue("");
                      setSearchPerformed(false);
                      setOrders([]);
                    }}
                    className="px-8 py-3 text-lg rounded-xl border-2 hover:bg-gray-50 transition-all duration-300"
                  >
                    Try Again
                  </Button>
                </motion.div>
              </motion.div>
            )}

            {/* Multiple orders list */}
            {orders.length > 1 && !selectedOrder && (
              <motion.div
                key="orders-list"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                    Found{" "}
                    <span className="bg-yellow-100 px-3">{orders.length}</span>{" "}
                    Orders
                  </h2>
                  <p className="text-gray-600 text-lg">
                    Click on any order to view detailed tracking
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {orders?.map((order, index) => (
                    <motion.div
                      key={order._id}
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ delay: index * 0.1, duration: 0.5 }}
                      whileHover={{ scale: 1.02, y: -5 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Card
                        className="cursor-pointer hover:shadow-2xl transition-all duration-300 border-l-4 border-l-blue-500 bg-white/80 backdrop-blur-sm overflow-hidden group py-0"
                        onClick={() => selectOrder(order)}
                      >
                        <CardContent className="p-6">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                  <Package className="w-6 h-6 text-blue-600" />
                                </div>
                                <h3 className="font-medium text-xl text-gray-900">
                                  Order #
                                  {order.reference_no ||
                                    order.invoice_id ||
                                    order._id.slice(-8)}
                                </h3>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="space-y-1">
                                  <p className="text-sm text-gray-500 uppercase tracking-wide">
                                    Status
                                  </p>
                                  <span
                                    className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${
                                      order.order_status === "delivered"
                                        ? "bg-green-100 text-green-800"
                                        : order.order_status === "processing"
                                          ? "bg-blue-100 text-blue-800"
                                          : order.order_status === "shipped"
                                            ? "bg-purple-100 text-purple-800"
                                            : "bg-gray-100 text-gray-800"
                                    }`}
                                  >
                                    {order.order_status_label ??
                                      order.order_status
                                        .replaceAll("_", " ")
                                        .toUpperCase()}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm text-gray-500 uppercase tracking-wide">
                                    Date
                                  </p>
                                  <p className="font-medium text-gray-900">
                                    {new Date(
                                      order.created_at,
                                    ).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    })}
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm text-gray-500 uppercase tracking-wide">
                                    Items
                                  </p>
                                  <p className="font-medium text-gray-900">
                                    {order.items_count} items
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="text-center lg:text-right">
                              <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-100">
                                <p className="text-sm text-gray-500 uppercase tracking-wide mb-1">
                                  Total Amount
                                </p>
                                <p className="text-3xl font-bold bg-gradient-to-r from-[#212222]/90  to-[#212222]/70 bg-clip-text text-transparent">
                                  ৳{order.grand_total.toLocaleString()}
                                </p>
                                <p
                                  className={`text-sm mt-2 px-2 py-1 rounded ${
                                    order.payment_status === "paid"
                                      ? "bg-green-100 text-green-700"
                                      : order.payment_status === "pending"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-gray-100 text-gray-700"
                                  }`}
                                >
                                  {order.payment_status.toUpperCase()}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-6 flex items-center justify-end text-[#212222]/90 group-hover:text-blue-700 transition-colors">
                            <span className="text-sm font-medium mr-2">
                              View Details
                            </span>
                            <motion.div
                              animate={{ x: [0, 5, 0] }}
                              transition={{ duration: 1.5, repeat: Infinity }}
                            >
                              →
                            </motion.div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Single order or selected order details */}
            {selectedOrder && (
              <motion.div
                key="order-details"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.6 }}
              >
                {orders.length > 1 && (
                  <motion.div
                    className="mb-4"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <Button
                      variant="outline"
                      onClick={goBackToList}
                      className="px-6 py-3 rounded-md border-2 hover:bg-gray-50 transition-all duration-300 font-medium"
                    >
                      ← Back to Orders List
                    </Button>
                  </motion.div>
                )}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                >
                  <OrderStepper
                    steps={getOrderSteps(
                      selectedOrder.order_status,
                      selectedOrder.created_at,
                      selectedOrder.delivered_at,
                      selectedOrder.completed_at,
                    )}
                    order={selectedOrder}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
