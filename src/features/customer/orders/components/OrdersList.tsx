"use client";

import { Package, Eye, Calendar, CreditCard, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { format } from "date-fns";
import { OrderListItem } from "../lib/api/ordersServer";

interface OrdersListProps {
  orders: OrderListItem[];
  hasOrdered: boolean;
}

const getStatusColor = (status: string) => {
  const statusColors: Record<string, string> = {
    pending: "bg-yellow-50 text-yellow-700 border-yellow-200",
    processing: "bg-blue-50 text-blue-700 border-blue-200",
    confirmed: "bg-cyan-50 text-cyan-700 border-cyan-200",
    in_courier: "bg-purple-50 text-purple-700 border-purple-200",
    delivered: "bg-green-50 text-green-700 border-green-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    returned: "bg-orange-50 text-orange-700 border-orange-200",
    hold: "bg-gray-50 text-gray-700 border-gray-200",
  };
  return statusColors[status] || "bg-gray-50 text-gray-700 border-gray-200";
};

const getPaymentStatusColor = (status: string) => {
  const statusColors: Record<string, string> = {
    paid: "bg-green-50 text-green-700 border-green-200",
    unpaid: "bg-red-50 text-red-700 border-red-200",
    partial: "bg-orange-50 text-orange-700 border-orange-200",
  };
  return statusColors[status] || "bg-gray-50 text-gray-700 border-gray-200";
};

export function OrdersList({ orders, hasOrdered }: OrdersListProps) {
  if (!hasOrdered) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-50 to-green-50 flex items-center justify-center mb-5 border border-emerald-100">
          <ShoppingBag
            className="w-10 h-10 text-emerald-600"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1.5">
          No orders yet
        </h3>
        <p className="text-sm text-gray-500 text-center mb-6 max-w-sm">
          You haven't placed any orders yet. Start shopping to see your orders
          here.
        </p>
        <Link href="/">
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white px-6">
            Start Shopping
          </Button>
        </Link>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-gray-50 to-slate-50 flex items-center justify-center mb-5 border border-gray-200">
          <Package className="w-10 h-10 text-gray-400" strokeWidth={1.5} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1.5">
          No orders found
        </h3>
        <p className="text-sm text-gray-500 text-center max-w-sm">
          We couldn't find any orders for your account.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {orders.map((order) => (
        <Card
          key={order._id}
          className="group overflow-hidden hover:shadow-lg transition-all duration-200 bg-gradient-to-tr from-emerald-200 via-gray-50 to-white border-gray-200"
        >
          <div className="px-4">
            {/* Header Section */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3.5 flex-1">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0 border border-emerald-100">
                  <Package
                    className="w-5 h-5 text-emerald-600"
                    strokeWidth={2}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 text-base mb-1">
                    #{order.invoice_id}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {format(new Date(order.createdAt), "MMM dd, yyyy")}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span>
                      {order.items_count}{" "}
                      {order.items_count === 1 ? "item" : "items"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-lg font-bold text-gray-900">
                  ৳{order.grand_total.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Status Section */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border ${getStatusColor(
                  order.order_status,
                )}`}
              >
                {order.order_status.replace(/_/g, " ").toUpperCase()}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${getPaymentStatusColor(
                  order.payment_status,
                )}`}
              >
                <CreditCard className="w-3 h-3" />
                {order.payment_status.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-end">
              {/* Action Section */}
              <Link
                href={`/customer/dashboard/orders/${order._id}`}
                className="block"
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full  sm:w-auto group-hover:bg-emerald-50 group-hover:border-emerald-200 group-hover:text-emerald-700 transition-colors"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
