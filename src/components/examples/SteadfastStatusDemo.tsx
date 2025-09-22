import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  SteadfastStatusBadge,
  SteadfastStatusIndicator,
  SteadfastStatusAlert,
  SteadfastStatusSummary,
  SteadfastToOrderStatusMapper,
} from "@/components/ui/steadfast-status";
import {
  SteadfastStatus,
  formatSteadfastStatus,
  getSteadfastStatusConfig,
  formatSteadfastStatusWithIcon,
  getSteadfastStatusProgress,
  isSteadfastApprovalPending,
  isSteadfastCompleted,
  isSteadfastCancelled,
  isSteadfastUnknown,
  mapSteadfastToOrderStatus,
  getSteadfastStatusesByCategory,
  parseSteadfastStatus,
  formatUnifiedStatus,
  statusNeedsAttention,
} from "@/utils/orderStatusFormatter";
import { toast } from "sonner";

/**
 * Steadfast Status Integration Demo
 * Demonstrates all Steadfast status utilities and components
 */
export default function SteadfastStatusDemo() {
  const [selectedStatus, setSelectedStatus] =
    useState<SteadfastStatus>("pending");
  const [demoConsignment, setDemoConsignment] =
    useState<SteadfastStatus>("in_review");

  // All available Steadfast statuses
  const allSteadfastStatuses: SteadfastStatus[] = [
    "pending",
    "delivered_approval_pending",
    "partial_delivered_approval_pending",
    "cancelled_approval_pending",
    "unknown_approval_pending",
    "delivered",
    "partial_delivered",
    "cancelled",
    "hold",
    "in_review",
    "unknown",
  ];

  const statusCategories = getSteadfastStatusesByCategory();

  // Sample status counts for summary
  const statusSummary = [
    { status: "pending" as SteadfastStatus, count: 25 },
    { status: "in_review" as SteadfastStatus, count: 12 },
    { status: "delivered_approval_pending" as SteadfastStatus, count: 8 },
    { status: "delivered" as SteadfastStatus, count: 156 },
    { status: "partial_delivered" as SteadfastStatus, count: 23 },
    { status: "cancelled" as SteadfastStatus, count: 5 },
    { status: "hold" as SteadfastStatus, count: 3 },
    { status: "unknown" as SteadfastStatus, count: 2 },
  ];

  // Handle approval actions
  const handleApproval = (
    action: "approve" | "reject",
    status: SteadfastStatus
  ) => {
    toast.success(
      `${
        action.charAt(0).toUpperCase() + action.slice(1)
      }d ${formatSteadfastStatus(status)}`
    );
  };

  const handleContactSupport = () => {
    toast.info("Contacting support team...");
  };

  const handleOrderStatusUpdate = (orderStatus: string) => {
    toast.success(`Order status updated to: ${orderStatus}`);
  };

  return (
    <div className="p-6 space-y-8 bg-gray-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">
          Steadfast Status Integration Demo
        </h1>
        <p className="text-muted-foreground">
          Comprehensive Steadfast courier status management for Holy Gift
          E-commerce
        </p>
      </div>

      {/* Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Steadfast Consignment Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <SteadfastStatusSummary statuses={statusSummary} />
        </CardContent>
      </Card>

      {/* Status Badge Variants */}
      <Card>
        <CardHeader>
          <CardTitle>Steadfast Status Badge Variants</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allSteadfastStatuses.map((status) => {
              const config = getSteadfastStatusConfig(status);
              return (
                <div key={status} className="space-y-3 p-4 border rounded-lg">
                  <h4 className="font-medium text-sm">{config.label}</h4>

                  {/* Default Badge */}
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">
                      Default
                    </span>
                    <SteadfastStatusBadge status={status} />
                  </div>

                  {/* Detailed Badge */}
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">
                      Detailed
                    </span>
                    <SteadfastStatusBadge status={status} variant="detailed" />
                  </div>

                  {/* Progress Badge */}
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">
                      With Progress
                    </span>
                    <SteadfastStatusBadge
                      status={status}
                      variant="progress"
                      showProgress={true}
                    />
                  </div>

                  {/* With Indicator */}
                  <div className="flex items-center space-x-2">
                    <SteadfastStatusIndicator status={status} />
                    <span className="text-sm">{config.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Interactive Status Manager */}
      <Card>
        <CardHeader>
          <CardTitle>Steadfast Status Manager</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">
              Current Steadfast Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as SteadfastStatus)
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              {allSteadfastStatuses.map((status) => (
                <option key={status} value={status}>
                  {formatSteadfastStatusWithIcon(status)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3">Status Details</h4>
              <div className="space-y-3">
                <SteadfastStatusBadge
                  status={selectedStatus}
                  variant="detailed"
                />
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Progress:</strong>{" "}
                    {getSteadfastStatusProgress(selectedStatus)}%
                  </p>
                  <p>
                    <strong>Needs Approval:</strong>{" "}
                    {isSteadfastApprovalPending(selectedStatus) ? "Yes" : "No"}
                  </p>
                  <p>
                    <strong>Is Completed:</strong>{" "}
                    {isSteadfastCompleted(selectedStatus) ? "Yes" : "No"}
                  </p>
                  <p>
                    <strong>Is Cancelled:</strong>{" "}
                    {isSteadfastCancelled(selectedStatus) ? "Yes" : "No"}
                  </p>
                  <p>
                    <strong>Needs Support:</strong>{" "}
                    {isSteadfastUnknown(selectedStatus) ? "Yes" : "No"}
                  </p>
                  <p>
                    <strong>Mapped Order Status:</strong>
                    <Badge variant="outline" className="ml-2">
                      {mapSteadfastToOrderStatus(selectedStatus)}
                    </Badge>
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Status Mapping</h4>
              <SteadfastToOrderStatusMapper
                steadfastStatus={selectedStatus}
                onOrderStatusChange={handleOrderStatusUpdate}
              />
            </div>
          </div>

          {/* Status Alerts */}
          <div className="space-y-3">
            <h4 className="font-medium">Status Alerts</h4>
            {(isSteadfastApprovalPending(selectedStatus) ||
              isSteadfastUnknown(selectedStatus)) && (
              <SteadfastStatusAlert
                status={selectedStatus}
                onApprove={() => handleApproval("approve", selectedStatus)}
                onReject={() => handleApproval("reject", selectedStatus)}
                onContactSupport={handleContactSupport}
              />
            )}
            {!isSteadfastApprovalPending(selectedStatus) &&
              !isSteadfastUnknown(selectedStatus) && (
                <p className="text-sm text-gray-500 italic">
                  No alerts for this status - everything is normal.
                </p>
              )}
          </div>
        </CardContent>
      </Card>

      {/* Status Categories */}
      <Card>
        <CardHeader>
          <CardTitle>Steadfast Status Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(statusCategories).map(([category, statuses]) => (
              <div key={category}>
                <h4 className="font-medium mb-3 capitalize flex items-center gap-2">
                  {category.replace(/_/g, " ")}
                  <Badge variant="outline" className="text-xs">
                    {statuses.length}
                  </Badge>
                </h4>
                <div className="space-y-2">
                  {statuses.map((status) => (
                    <SteadfastStatusBadge key={status} status={status} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Integration Examples */}
      <Card>
        <CardHeader>
          <CardTitle>Integration Examples</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* API Response Handling */}
            <div>
              <h4 className="font-medium mb-3">API Response Handling</h4>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg text-sm font-mono space-y-2">
                <div>// Parse API response</div>
                <div>const apiStatus = "delivered_approval_pending";</div>
                <div>
                  const steadfastStatus = parseSteadfastStatus(apiStatus);
                </div>
                <div>
                  const orderStatus =
                  mapSteadfastToOrderStatus(steadfastStatus);
                </div>
                <div></div>
                <div>// Display in UI</div>
                <div>
                  &lt;SteadfastStatusBadge status=&#123;steadfastStatus&#125;
                  variant="detailed" /&gt;
                </div>
                <div></div>
                <div>// Check if needs attention</div>
                <div>
                  if (statusNeedsAttention(apiStatus, "steadfast")) &#123;
                </div>
                <div> // Show alert or notification</div>
                <div>&#125;</div>
              </div>
            </div>

            {/* Unified Status Handling */}
            <div>
              <h4 className="font-medium mb-3">Unified Status Handling</h4>
              <div className="space-y-3">
                <div className="p-3 border rounded-lg">
                  <div className="text-sm font-medium mb-2">Order Status:</div>
                  <div>{formatUnifiedStatus("in_courier", "order")}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm font-medium mb-2">
                    Steadfast Status:
                  </div>
                  <div>
                    {formatUnifiedStatus(
                      "delivered_approval_pending",
                      "steadfast"
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Real-time Updates */}
            <div>
              <h4 className="font-medium mb-3">Real-time Status Updates</h4>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDemoConsignment("pending")}
                >
                  Set Pending
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDemoConsignment("delivered_approval_pending")
                  }
                >
                  Set Delivered (Pending Approval)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDemoConsignment("delivered")}
                >
                  Set Delivered
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDemoConsignment("cancelled")}
                >
                  Set Cancelled
                </Button>
              </div>
              <div className="mt-4 p-4 border rounded-lg bg-white">
                <div className="text-sm text-gray-600 mb-2">
                  Current Demo Status:
                </div>
                <SteadfastStatusBadge
                  status={demoConsignment}
                  variant="detailed"
                />
                {(isSteadfastApprovalPending(demoConsignment) ||
                  isSteadfastUnknown(demoConsignment)) && (
                  <div className="mt-3">
                    <SteadfastStatusAlert
                      status={demoConsignment}
                      onApprove={() =>
                        handleApproval("approve", demoConsignment)
                      }
                      onReject={() => handleApproval("reject", demoConsignment)}
                      onContactSupport={handleContactSupport}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Best Practices */}
      <Card>
        <CardHeader>
          <CardTitle>Best Practices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">✅ Do's</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>
                  • Use parseSteadfastStatus() to handle API responses safely
                </li>
                <li>
                  • Map Steadfast statuses to order statuses for consistency
                </li>
                <li>• Show alerts for approval pending and unknown statuses</li>
                <li>• Use the detailed variant for admin interfaces</li>
                <li>• Check statusNeedsAttention() for notifications</li>
              </ul>
            </div>

            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <h4 className="font-medium text-red-900 mb-2">❌ Don'ts</h4>
              <ul className="text-sm text-red-800 space-y-1">
                <li>• Don't directly use raw API status strings in UI</li>
                <li>• Don't ignore approval pending statuses</li>
                <li>• Don't hardcode status colors - use the config</li>
                <li>• Don't forget to handle unknown statuses gracefully</li>
                <li>• Don't mix order and Steadfast status types</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
