import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  OrderStatusBadge,
  OrderStatusIndicator,
  OrderStatusSelect,
  OrderStatusTimeline,
  OrderStatusSummary,
} from "@/components/ui/order-status";
import {
  OrderStatus,
  getAllOrderStatuses,
  getNextPossibleStatuses,
  isStatusTransitionAllowed,
  getStatusesByCategory,
  formatOrderStatus,
  getStatusDescription,
  getStatusProgress,
  formatStatusWithIcon,
} from "@/utils/orderStatusFormatter";

/**
 * Order Status Demo Component
 * Demonstrates all the order status utilities and components
 */
export default function OrderStatusDemo() {
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>("pending");
  const [demoOrder, setDemoOrder] = useState<OrderStatus>("processing");

  const allStatuses = getAllOrderStatuses();
  const statusCategories = getStatusesByCategory();
  const nextPossibleStatuses = getNextPossibleStatuses(selectedStatus);

  // Sample status counts for summary
  const statusSummary = [
    { status: "pending" as OrderStatus, count: 15 },
    { status: "processing" as OrderStatus, count: 23 },
    { status: "in_courier" as OrderStatus, count: 18 },
    { status: "delivered" as OrderStatus, count: 142 },
    { status: "completed" as OrderStatus, count: 98 },
    { status: "cancelled" as OrderStatus, count: 7 },
  ];

  return (
    <div className="p-6 space-y-8 bg-gray-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Order Status Formatter Demo</h1>
        <p className="text-muted-foreground">
          Comprehensive order status utilities for the Holy Gift E-commerce
          platform
        </p>
      </div>

      {/* Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Order Status Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderStatusSummary statuses={statusSummary} />
        </CardContent>
      </Card>

      {/* Status Badge Variants */}
      <Card>
        <CardHeader>
          <CardTitle>Status Badge Variants</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {allStatuses.map((status) => (
              <div key={status} className="space-y-3">
                <h4 className="font-medium text-sm">
                  {formatOrderStatus(status)}
                </h4>

                {/* Default Badge */}
                <div>
                  <span className="text-xs text-gray-500 block mb-1">
                    Default
                  </span>
                  <OrderStatusBadge status={status} />
                </div>

                {/* Minimal Badge */}
                <div>
                  <span className="text-xs text-gray-500 block mb-1">
                    Minimal
                  </span>
                  <OrderStatusBadge status={status} variant="minimal" />
                </div>

                {/* With Indicator */}
                <div className="flex items-center space-x-2">
                  <OrderStatusIndicator status={status} />
                  <span className="text-sm">{formatOrderStatus(status)}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Interactive Status Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Interactive Status Manager</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">
              Current Order Status
            </label>
            <OrderStatusSelect
              value={selectedStatus}
              onChange={setSelectedStatus}
              allowedStatuses={allStatuses}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3">Current Status Details</h4>
              <div className="space-y-2">
                <OrderStatusBadge status={selectedStatus} variant="detailed" />
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Description:</strong>{" "}
                    {getStatusDescription(selectedStatus)}
                  </p>
                  <p>
                    <strong>Progress:</strong>{" "}
                    {getStatusProgress(selectedStatus)}%
                  </p>
                  <p>
                    <strong>Formatted:</strong>{" "}
                    {formatStatusWithIcon(selectedStatus)}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Next Possible Statuses</h4>
              <div className="space-y-2">
                {nextPossibleStatuses.length > 0 ? (
                  nextPossibleStatuses.map((status) => (
                    <div
                      key={status}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <OrderStatusBadge status={status} showIcon={false} />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedStatus(status)}
                      >
                        Transition
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No further transitions available (final status)
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Order Status Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <OrderStatusTimeline currentStatus={demoOrder} />

            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDemoOrder("pending")}
              >
                Reset to Pending
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDemoOrder("processing")}
              >
                Set Processing
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDemoOrder("in_courier")}
              >
                Set In Courier
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDemoOrder("delivered")}
              >
                Set Delivered
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDemoOrder("completed")}
              >
                Set Completed
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Categories */}
      <Card>
        <CardHeader>
          <CardTitle>Status Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Object.entries(statusCategories).map(([category, statuses]) => (
              <div key={category}>
                <h4 className="font-medium mb-3 capitalize">
                  {category} Statuses
                </h4>
                <div className="space-y-2">
                  {statuses.map((status) => (
                    <OrderStatusBadge key={status} status={status} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Progress Bars */}
      <Card>
        <CardHeader>
          <CardTitle>Status Progress Indicators</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {allStatuses.slice(0, 8).map((status) => (
              <OrderStatusBadge
                key={status}
                status={status}
                variant="progress"
                showProgress={true}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* API Examples */}
      <Card>
        <CardHeader>
          <CardTitle>API Usage Examples</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-gray-900 text-green-400 p-4 rounded-lg text-sm font-mono space-y-2">
            <div>// Import utilities</div>
            <div>
              import {"{"} formatOrderStatus, getStatusConfig {","}{" "}
              OrderStatusBadge {"}"} from '@/utils/orderStatusFormatter';
            </div>
            <div></div>
            <div>// Format status for display</div>
            <div>
              const statusLabel = formatOrderStatus('in_courier'); // "In
              Courier"
            </div>
            <div></div>
            <div>// Get status configuration</div>
            <div>const config = getStatusConfig('delivered');</div>
            <div>
              // {"{"} label: "Delivered", color: "#059669", icon: "📦" {"}"}
            </div>
            <div></div>
            <div>// Use React component</div>
            <div>
              &lt;OrderStatusBadge status="processing" variant="detailed" /&gt;
            </div>
            <div></div>
            <div>// Check status transitions</div>
            <div>
              const canTransition = isStatusTransitionAllowed('processing',
              'in_courier'); // true
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
