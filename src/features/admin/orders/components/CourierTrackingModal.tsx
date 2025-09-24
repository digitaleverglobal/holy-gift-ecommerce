"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Truck,
  Clock,
  MapPin,
  Package,
  CheckCircle,
  XCircle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Activity,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { CourierTrackingData } from "../types/order-management";

interface CourierTrackingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string | null;
}

export function CourierTrackingModal({
  open,
  onOpenChange,
  orderId,
}: CourierTrackingModalProps) {
  const [loading, setLoading] = useState(false);
  const [trackingData, setTrackingData] = useState<CourierTrackingData | null>(
    null
  );

  useEffect(() => {
    if (open && orderId) {
      fetchTrackingData(orderId);
    }
  }, [open, orderId]);

  const fetchTrackingData = async (id: string) => {
    setLoading(true);
    try {
      // This would be your actual API call
      // const response = await fetch(`/api/admin/orders/${id}/courier-tracking`);
      // const data = await response.json();

      // Mock data for demonstration
      const mockData: CourierTrackingData = {
        orderId: id,
        invoiceId: "INV-2024-001",
        courierInvoiceNumber: "SF-123456789",
        courierName: "Steadfast",
        steadfastStatus: "DELIVERED_APPROVAL_PENDING",
        submittedAt: "2024-03-15T10:30:00Z",
        trackingHistory: [
          {
            status: "ORDER_RECEIVED",
            timestamp: "2024-03-15T10:30:00Z",
            description: "Order received at Steadfast warehouse",
            location: "Dhaka Hub",
          },
          {
            status: "IN_TRANSIT",
            timestamp: "2024-03-15T14:20:00Z",
            description: "Package dispatched from origin hub",
            location: "Dhaka Hub",
          },
          {
            status: "OUT_FOR_DELIVERY",
            timestamp: "2024-03-16T09:15:00Z",
            description: "Out for delivery",
            location: "Chittagong Delivery Center",
          },
          {
            status: "DELIVERED",
            timestamp: "2024-03-16T15:45:00Z",
            description: "Package delivered successfully",
            location: "Customer Location",
          },
          {
            status: "DELIVERED_APPROVAL_PENDING",
            timestamp: "2024-03-16T15:45:00Z",
            description: "Delivered - waiting for admin approval",
            location: "Customer Location",
          },
        ],
        customerSuccessMetrics: {
          totalOrders: 15,
          successCount: 12,
          failedCount: 3,
          successPercentage: 80,
          courierBreakdown: {
            steadfast: {
              total: 8,
              success: 7,
              failed: 1,
              percentage: 87.5,
            },
            redx: {
              total: 4,
              success: 3,
              failed: 1,
              percentage: 75,
            },
            pathao: {
              total: 3,
              success: 2,
              failed: 1,
              percentage: 66.7,
            },
          },
        },
      };

      setTrackingData(mockData);
    } catch (error) {
      console.error("Failed to fetch tracking data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    const statusMap: { [key: string]: React.ReactElement } = {
      ORDER_RECEIVED: <Package className="h-4 w-4 text-blue-500" />,
      IN_TRANSIT: <Truck className="h-4 w-4 text-orange-500" />,
      OUT_FOR_DELIVERY: <MapPin className="h-4 w-4 text-purple-500" />,
      DELIVERED: <CheckCircle className="h-4 w-4 text-green-500" />,
      DELIVERED_APPROVAL_PENDING: <Clock className="h-4 w-4 text-yellow-500" />,
      CANCELLED: <XCircle className="h-4 w-4 text-red-500" />,
      RETURNED: <AlertCircle className="h-4 w-4 text-gray-500" />,
    };

    return statusMap[status] || <Activity className="h-4 w-4 text-gray-500" />;
  };

  const getStatusBadgeColor = (status: string) => {
    const colorMap: { [key: string]: string } = {
      ORDER_RECEIVED: "bg-blue-100 text-blue-800 border-blue-200",
      IN_TRANSIT: "bg-orange-100 text-orange-800 border-orange-200",
      OUT_FOR_DELIVERY: "bg-purple-100 text-purple-800 border-purple-200",
      DELIVERED: "bg-green-100 text-green-800 border-green-200",
      DELIVERED_APPROVAL_PENDING:
        "bg-yellow-100 text-yellow-800 border-yellow-200",
      CANCELLED: "bg-red-100 text-red-800 border-red-200",
      RETURNED: "bg-gray-100 text-gray-800 border-gray-200",
    };

    return colorMap[status] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">
                Loading tracking information...
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!trackingData) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <div className="text-center py-8 text-muted-foreground">
            No tracking data available
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Courier Tracking Details
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Tracking History */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Order Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Invoice ID
                    </p>
                    <p className="font-mono">{trackingData.invoiceId}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Courier Invoice
                    </p>
                    <p className="font-mono">
                      {trackingData.courierInvoiceNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Courier
                    </p>
                    <Badge variant="outline" className="capitalize">
                      {trackingData.courierName}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Submitted At
                    </p>
                    <p className="text-sm">
                      {format(
                        new Date(trackingData.submittedAt),
                        "MMM dd, yyyy hh:mm a"
                      )}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">
                    Current Status
                  </p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-sm",
                      getStatusBadgeColor(trackingData.steadfastStatus)
                    )}
                  >
                    {trackingData.steadfastStatus.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Tracking Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tracking History</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-4">
                    {trackingData.trackingHistory.map((event, index) => (
                      <div key={index} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                            {getStatusIcon(event.status)}
                          </div>
                          {index < trackingData.trackingHistory.length - 1 && (
                            <div className="h-8 w-px bg-border mt-2" />
                          )}
                        </div>

                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">
                              {event.status.replace(/_/g, " ")}
                            </h4>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {format(
                                new Date(event.timestamp),
                                "MMM dd, hh:mm a"
                              )}
                            </div>
                          </div>

                          <p className="text-sm text-muted-foreground">
                            {event.description}
                          </p>

                          {event.location && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              {event.location}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Success Metrics */}
          <div className="space-y-6">
            {/* Overall Success Rate */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Customer Success Rate</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary">
                    {trackingData.customerSuccessMetrics.successPercentage}%
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Overall Success Rate
                  </p>
                </div>

                <Progress
                  value={trackingData.customerSuccessMetrics.successPercentage}
                  className="h-2"
                />

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-semibold">
                      {trackingData.customerSuccessMetrics.totalOrders}
                    </p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-green-600">
                      {trackingData.customerSuccessMetrics.successCount}
                    </p>
                    <p className="text-xs text-muted-foreground">Success</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-red-600">
                      {trackingData.customerSuccessMetrics.failedCount}
                    </p>
                    <p className="text-xs text-muted-foreground">Failed</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Courier Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Courier Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(
                  trackingData.customerSuccessMetrics.courierBreakdown
                ).map(([courier, metrics]) => (
                  <div key={courier} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium capitalize">
                          {courier}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-medium">
                          {metrics.percentage.toFixed(1)}%
                        </span>
                        {metrics.percentage >= 80 ? (
                          <TrendingUp className="h-3 w-3 text-green-500" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-red-500" />
                        )}
                      </div>
                    </div>

                    <Progress value={metrics.percentage} className="h-1.5" />

                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>
                        {metrics.success}/{metrics.total} successful
                      </span>
                      <span>{metrics.failed} failed</span>
                    </div>

                    <Separator />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Action Buttons or Additional Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Need to take action on this delivery? Contact customer support
                  or update the order status.
                </p>
                {/* Add action buttons here if needed */}
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
