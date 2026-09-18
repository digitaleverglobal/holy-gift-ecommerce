"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Unlink } from "lucide-react";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import type { ICourierUnlinkHistoryDisplay } from "../types/order-details";
import { formatDate } from "../utils/orderDetailsUtil";

interface CourierUnlinkHistorySectionProps {
  history: ICourierUnlinkHistoryDisplay[];
}

/**
 * Every time this order was pulled back out of a courier. Entries are appended
 * by the unlink API, so an order unlinked more than once shows every event
 * (newest first) — nothing is ever overwritten.
 */
export function CourierUnlinkHistorySection({
  history,
}: CourierUnlinkHistorySectionProps) {
  const { resolve } = useOrderStatuses();

  if (!history || history.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Unlink className="h-5 w-5" />
          Courier Unlink History
          <Badge variant="outline" className="text-xs">
            {history.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {history.map((entry) => (
          <div
            key={entry.id || entry.unlinked_at}
            className="rounded-md border bg-muted/30 p-3 text-sm space-y-1"
          >
            <div className="font-medium text-gray-900">
              {formatDate(entry.unlinked_at)}
            </div>
            <div className="text-gray-600">
              By: {entry.unlinked_by || "Unknown"}
            </div>
            <div className="text-gray-600">
              Previous Status: {resolve(entry.previous_status).label}
            </div>
            <div className="text-gray-600">
              New Status: {resolve(entry.new_status).label}
            </div>
            <div className="text-gray-600">
              Courier: {entry.previous_courier || "N/A"}
            </div>
            {entry.previous_consignment_id && (
              <div className="text-gray-600">
                Consignment ID:{" "}
                <span className="font-mono text-xs">
                  {entry.previous_consignment_id}
                </span>
              </div>
            )}
            {entry.previous_tracking_code && (
              <div className="text-gray-600">
                Tracking Code:{" "}
                <span className="font-mono text-xs">
                  {entry.previous_tracking_code}
                </span>
              </div>
            )}
            {entry.reason && (
              <div className="text-gray-600">Reason: {entry.reason}</div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
