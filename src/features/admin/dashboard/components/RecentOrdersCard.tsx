"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Eye, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/utils/formatCurrency";
import { format } from "date-fns";

interface RecentOrder {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

interface RecentOrdersResponse {
  success: boolean;
  data: {
    orders: RecentOrder[];
    total: number;
  };
  message?: string;
}

export const RecentOrdersCard: React.FC = () => {
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchRecentOrders = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(
        "/api/admin/dashboard/recent-orders?limit=5",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: RecentOrdersResponse = await response.json();

      if (data.success) {
        setOrders(data.data.orders);
      } else {
        setError("Failed to fetch recent orders");
      }
    } catch (err: any) {
      console.error("Recent orders fetch error:", err);
      setError(err.message || "An error occurred while fetching data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentOrders();
  }, []);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      delivered: "bg-green-100 text-green-800 border-green-200",
      completed: "bg-blue-100 text-blue-800 border-blue-200",
      confirmed: "bg-yellow-100 text-yellow-800 border-yellow-200",
      processing: "bg-purple-100 text-purple-800 border-purple-200",
      pending: "bg-gray-100 text-gray-800 border-gray-200",
      cancelled: "bg-red-100 text-red-800 border-red-200",
      returned: "bg-orange-100 text-orange-800 border-orange-200",
      in_courier: "bg-indigo-100 text-indigo-800 border-indigo-200",
      hold: "bg-gray-100 text-gray-800 border-gray-200",
    };
    return colors[status] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, " ").toUpperCase();
  };

  const handleViewOrder = (orderId: string) => {
    router.push(`/admin/order-management/${orderId}`);
  };

  const handleRefresh = () => {
    fetchRecentOrders();
  };

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-base font-medium">Recent Orders</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <p>Failed to load recent orders</p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="mt-2"
            >
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base font-medium">Recent Orders</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="flex flex-col items-end space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <p>No recent orders found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm text-gray-900">
                      {order.orderId}
                    </span>
                    <Badge
                      variant="secondary"
                      className={`text-xs px-2 py-1 ${getStatusColor(
                        order.status
                      )}`}
                    >
                      {formatStatus(order.status)}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700 truncate">
                    {order.customerName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(order.createdAt), "MMM dd, yyyy")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-semibold text-sm text-gray-900">
                    {formatCurrency(order.totalAmount)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleViewOrder(order.id)}
                    className="h-6 px-2 text-xs text-blue-600 hover:text-blue-800"
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    Details
                  </Button>
                </div>
              </div>
            ))}

            {orders.length > 0 && (
              <div className="pt-2 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push("/admin/order-management")}
                  className="w-full text-sm text-blue-600 hover:text-blue-800"
                >
                  View All Orders
                  <ExternalLink className="h-3 w-3 ml-1" />
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
