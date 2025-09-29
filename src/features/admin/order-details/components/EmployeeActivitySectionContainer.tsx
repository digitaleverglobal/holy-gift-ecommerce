"use client";

import { useState, useEffect } from "react";
import { EmployeeActivitySection } from "./EmployeeActivitySection";
import type { EmployeeActivity } from "../types/order-details";
import axios from "axios";

interface EmployeeActivitySectionContainerProps {
  orderId: string;
  refreshTrigger?: number; // Optional prop to trigger refresh
}

export function EmployeeActivitySectionContainer({
  orderId,
  refreshTrigger,
}: EmployeeActivitySectionContainerProps) {
  const [activities, setActivities] = useState<EmployeeActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivities = async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch activity logs for this order
      const queryParams = new URLSearchParams({
        entity_type: "Order",
        entity_id: orderId,
        page: "1",
        limit: "50",
      });

      const response = await axios.get(
        `/api/admin/activity-logs?${queryParams}`
      );

      if (response.data.success) {
        // Transform ActivityLog data to EmployeeActivity format
        const transformedActivities: EmployeeActivity[] =
          response.data.data.logs.map((log: any) => ({
            id: log._id,
            date: log.created_at,
            employee: {
              id: log.user_id._id || log._id, // Use user_id._id or fallback to log._id
              name: log.user_id.name,
            },
            action: formatActionType(log.action_type, log.description),
            oldValue: log.metadata?.oldData
              ? typeof log.metadata.oldData === "object"
                ? JSON.stringify(log.metadata.oldData, null, 2)
                : String(log.metadata.oldData)
              : undefined,
            newValue: log.metadata?.newData
              ? typeof log.metadata.newData === "object"
                ? JSON.stringify(log.metadata.newData, null, 2)
                : String(log.metadata.newData)
              : undefined,
            updatedDate: log.created_at,
          }));

        setActivities(transformedActivities);
      } else {
        setError("Failed to load activity logs");
      }
    } catch (err) {
      console.error("Error loading activities:", err);
      setError("Failed to load activity logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [orderId, refreshTrigger]);

  // Format action type to be more readable
  const formatActionType = (actionType: string, description: string) => {
    // Check description first for specific actions
    const descLower = description.toLowerCase();

    if (descLower.includes("created") && descLower.includes("note")) {
      if (descLower.includes("order_note")) return "Order Note Created";
      if (descLower.includes("staff_note")) return "Staff Note Created";
      if (descLower.includes("packaging_note")) return "Packaging Note Created";
      if (descLower.includes("customer_note")) return "Customer Note Created";
      return "Note Created";
    }

    if (descLower.includes("updated") && descLower.includes("note")) {
      if (descLower.includes("order_note")) return "Order Note Updated";
      if (descLower.includes("staff_note")) return "Staff Note Updated";
      if (descLower.includes("packaging_note")) return "Packaging Note Updated";
      if (descLower.includes("customer_note")) return "Customer Note Updated";
      return "Note Updated";
    }

    if (descLower.includes("deleted") && descLower.includes("note")) {
      if (descLower.includes("order_note")) return "Order Note Deleted";
      if (descLower.includes("staff_note")) return "Staff Note Deleted";
      if (descLower.includes("packaging_note")) return "Packaging Note Deleted";
      if (descLower.includes("customer_note")) return "Customer Note Deleted";
      return "Note Deleted";
    }

    // Generic action type mapping
    switch (actionType) {
      case "create":
        return "Created";
      case "update":
        if (descLower.includes("status")) return "Status Updated";
        return "Updated";
      case "delete":
        return "Deleted";
      default:
        // Use the description if it's more descriptive, otherwise action type
        return description || actionType;
    }
  };

  if (loading) {
    return (
      <div className="border rounded-lg p-8">
        <div className="flex items-center justify-center space-x-3">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
          <span className="text-gray-600">Loading activity timeline...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border rounded-lg p-8">
        <div className="text-center text-red-600 space-y-2">
          <p className="font-medium">Error loading activity timeline</p>
          <p className="text-sm text-gray-500">{error}</p>
          <button
            onClick={() => {
              setError(null);
              setLoading(true);
              loadActivities();
            }}
            className="text-blue-600 hover:text-blue-800 text-sm underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return <EmployeeActivitySection activities={activities} />;
}
