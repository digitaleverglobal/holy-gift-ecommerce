"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Clock,
  User,
  Calendar,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  XCircle,
  Package,
  Truck,
  Home,
} from "lucide-react";
import type { IStatusTracking } from "../types/order-details";

interface OrderStatusTrackingProps {
  statusTracking: IStatusTracking[];
}

export function OrderStatusTracking({
  statusTracking,
}: OrderStatusTrackingProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusIcon = (status: string) => {
    const statusLower = status.toLowerCase();

    if (statusLower.includes("pending")) {
      return <AlertCircle className="h-4 w-4" />;
    }
    if (
      statusLower.includes("confirmed") ||
      statusLower.includes("processing")
    ) {
      return <Package className="h-4 w-4" />;
    }
    if (statusLower.includes("courier") || statusLower.includes("shipped")) {
      return <Truck className="h-4 w-4" />;
    }
    if (
      statusLower.includes("delivered") ||
      statusLower.includes("completed")
    ) {
      return <CheckCircle className="h-4 w-4" />;
    }
    if (statusLower.includes("cancelled") || statusLower.includes("returned")) {
      return <XCircle className="h-4 w-4" />;
    }

    return <Clock className="h-4 w-4" />;
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();

    if (statusLower.includes("pending")) {
      return "text-yellow-600 bg-yellow-50 border-yellow-200";
    }
    if (statusLower.includes("confirmed")) {
      return "text-blue-600 bg-blue-50 border-blue-200";
    }
    if (statusLower.includes("processing")) {
      return "text-purple-600 bg-purple-50 border-purple-200";
    }
    if (statusLower.includes("courier") || statusLower.includes("shipped")) {
      return "text-orange-600 bg-orange-50 border-orange-200";
    }
    if (
      statusLower.includes("delivered") ||
      statusLower.includes("completed")
    ) {
      return "text-green-600 bg-green-50 border-green-200";
    }
    if (statusLower.includes("cancelled") || statusLower.includes("returned")) {
      return "text-red-600 bg-red-50 border-red-200";
    }

    return "text-gray-600 bg-gray-50 border-gray-200";
  };

  const getStatusBadgeColor = (status: string) => {
    const statusLower = status.toLowerCase();

    if (statusLower.includes("pending")) {
      return "bg-yellow-100 text-yellow-800";
    }
    if (statusLower.includes("confirmed")) {
      return "bg-blue-100 text-blue-800";
    }
    if (statusLower.includes("processing")) {
      return "bg-purple-100 text-purple-800";
    }
    if (statusLower.includes("courier") || statusLower.includes("shipped")) {
      return "bg-orange-100 text-orange-800";
    }
    if (
      statusLower.includes("delivered") ||
      statusLower.includes("completed")
    ) {
      return "bg-green-100 text-green-800";
    }
    if (statusLower.includes("cancelled") || statusLower.includes("returned")) {
      return "bg-red-100 text-red-800";
    }

    return "bg-gray-100 text-gray-800";
  };

  // Sort status tracking by date DESC (most recent first)
  const sortedStatusTracking = [...statusTracking].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Order Status History ({statusTracking.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {statusTracking.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No status history available</p>
            <p className="text-sm">Status changes will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedStatusTracking.map((status, index) => (
              <div key={status.id} className="relative">
                {/* Timeline connector line (except for last item) */}
                {index < sortedStatusTracking.length - 1 && (
                  <div className="absolute left-6 top-12 w-0.5 h-8 bg-gray-200" />
                )}

                <div className="flex gap-4 p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                  {/* Timeline dot with status icon */}
                  <div
                    className={`
                    flex items-center justify-center w-12 h-12 rounded-full border-2
                    ${getStatusColor(status.to)}
                  `}
                  >
                    {getStatusIcon(status.to)}
                  </div>

                  {/* Status Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Show transition if there was a previous status */}
                        {status.from ? (
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusBadgeColor(status.from)}>
                              {status.from}
                            </Badge>
                            <ArrowRight className="h-4 w-4 text-gray-400" />
                            <Badge className={getStatusBadgeColor(status.to)}>
                              {status.to}
                            </Badge>
                          </div>
                        ) : (
                          <Badge className={getStatusBadgeColor(status.to)}>
                            {status.to}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(status.date)}</span>
                      </div>
                    </div>

                    {/* Employee information */}
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <User className="h-3 w-3" />
                      <span>
                        Updated by{" "}
                        <span className="font-medium">
                          {status.addedBy.name}
                        </span>
                      </span>
                    </div>

                    {/* Status description based on the status type */}
                    <div className="mt-2 text-sm text-gray-700">
                      {status.from ? (
                        <p>
                          Order status changed from{" "}
                          <span className="font-medium">{status.from}</span> to{" "}
                          <span className="font-medium">{status.to}</span>
                        </p>
                      ) : (
                        <p>
                          Order created with status{" "}
                          <span className="font-medium">{status.to}</span>
                        </p>
                      )}
                    </div>

                    {/* Timeline indicator for current/latest status */}
                    {index === 0 && (
                      <div className="mt-3 flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-sm font-medium text-green-700">
                          Current Status
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary statistics */}
        {statusTracking.length > 0 && (
          <>
            <Separator className="my-6" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">
                  {statusTracking.length}
                </div>
                <div className="text-sm text-gray-600">Total Updates</div>
              </div>

              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">
                  {formatDate(
                    sortedStatusTracking[sortedStatusTracking.length - 1].date
                  )}
                </div>
                <div className="text-sm text-gray-600">Order Created</div>
              </div>

              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">
                  {formatDate(sortedStatusTracking[0].date)}
                </div>
                <div className="text-sm text-gray-600">Last Updated</div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
