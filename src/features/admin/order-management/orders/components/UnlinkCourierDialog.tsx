"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { courierUnlinkTargetsFromList } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";
import { DEFAULT_COURIER_UNLINK_TARGET } from "@/features/admin/orders/constants/order-constants";
import { ReusableSelect } from "./ReusableSelect";

/** Minimal shape the dialog needs — order rows and the details page both fit. */
export interface UnlinkableOrder {
  _id: string;
  invoice_id?: string | null;
  order_status: string;
}

interface UnlinkCourierDialogProps {
  isOpen: boolean;
  onClose: () => void;
  orders: UnlinkableOrder[];
  /** Fired after a successful unlink so the caller can refresh / clear selection */
  onUnlinked?: (result: { unlinkedCount: number; newStatus: string }) => void;
}

export function UnlinkCourierDialog({
  isOpen,
  onClose,
  orders,
  onUnlinked,
}: UnlinkCourierDialogProps) {
  const { statuses, resolve } = useOrderStatuses();
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [reason, setReason] = useState("");
  const [isUnlinking, setIsUnlinking] = useState(false);

  // Same destination list the API validates against (registry-backed, so
  // custom statuses acting as pending/confirmed/… are included).
  const targetOptions = useMemo(
    () =>
      courierUnlinkTargetsFromList(statuses).map((status) => ({
        label: status.label,
        value: status.slug,
      })),
    [statuses],
  );

  // Only orders still in courier can be unlinked; the rest are shown as skipped.
  const eligibleOrders = useMemo(
    () =>
      orders.filter(
        (order) => resolve(order.order_status).actsAs === "in_courier",
      ),
    [orders, resolve],
  );
  const skippedCount = orders.length - eligibleOrders.length;

  // Pre-select the pre-courier default once the registry has loaded
  useEffect(() => {
    if (!isOpen || selectedStatus) return;
    const preferred = targetOptions.find(
      (option) => option.value === DEFAULT_COURIER_UNLINK_TARGET,
    );
    if (preferred) setSelectedStatus(preferred.value);
  }, [isOpen, selectedStatus, targetOptions]);

  const handleClose = () => {
    if (isUnlinking) return;
    setReason("");
    onClose();
  };

  const handleUnlink = async () => {
    if (eligibleOrders.length === 0) {
      toast.error("None of the selected orders are currently in courier");
      return;
    }

    if (!selectedStatus) {
      toast.error("Please select the status to move the order(s) to");
      return;
    }

    setIsUnlinking(true);

    try {
      const response = await fetch("/api/admin/orders/unlink-courier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderIds: eligibleOrders.map((order) => order._id),
          newStatus: selectedStatus,
          reason: reason.trim() || undefined,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || result.error?.message || "Failed to unlink orders",
        );
      }

      const unlinkedCount = result.data?.unlinkedCount ?? eligibleOrders.length;
      const statusLabel = resolve(selectedStatus).label;

      toast.success(
        `Unlinked ${unlinkedCount} order(s) from courier and moved them to ${statusLabel}`,
      );

      const apiSkipped = result.data?.skipped?.length || 0;
      if (apiSkipped > 0) {
        toast.warning(
          `${apiSkipped} order(s) were skipped — some selected orders are no longer in courier`,
        );
      }

      setReason("");
      onUnlinked?.({ unlinkedCount, newStatus: selectedStatus });
      onClose();
    } catch (error) {
      console.error("Error unlinking orders from courier:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to unlink orders",
      );
    } finally {
      setIsUnlinking(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Unlink from Courier
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 text-sm text-gray-600">
            <p>
              Are you sure you want to unlink{" "}
              <strong>
                {eligibleOrders.length} selected order
                {eligibleOrders.length === 1 ? "" : "s"}
              </strong>{" "}
              from the courier?
            </p>
            <p>
              This will remove the courier-related information (courier,
              consignment ID, tracking code, submitted at) and move the order
              {eligibleOrders.length === 1 ? "" : "s"} back to a normal order
              status. The stock reduced at courier submission is restored.
            </p>
            <p className="text-xs">
              The order is not deleted, and this does not cancel the parcel with
              the courier — contact the courier separately if needed.
            </p>
          </div>

          {skippedCount > 0 && (
            <div className="rounded border border-amber-200 bg-amber-50 p-2 text-sm text-amber-700">
              ⚠️ {skippedCount} selected order(s) are not in courier and will be
              skipped.
            </div>
          )}

          {eligibleOrders.length > 0 && eligibleOrders.length <= 10 && (
            <div className="max-h-28 overflow-y-auto rounded-md bg-gray-50 p-3 text-sm">
              {eligibleOrders.map((order) => (
                <div key={order._id}>
                  Invoice: <span className="font-medium">
                    {order.invoice_id || order._id}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div>
            <Label className="text-sm font-medium">Move order(s) to</Label>
            <div className="mt-1">
              <ReusableSelect
                options={targetOptions}
                label="Order Status"
                placeholder="Select a status"
                value={selectedStatus}
                onChange={(value) => setSelectedStatus(value)}
                className="w-full"
                disabled={isUnlinking}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="unlink-reason" className="text-sm font-medium">
              Reason (optional)
            </Label>
            <Textarea
              id="unlink-reason"
              placeholder="e.g. Customer refused to receive the order"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 min-h-[80px] focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none"
              maxLength={500}
              disabled={isUnlinking}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={handleClose} disabled={isUnlinking}>
              Cancel
            </Button>
            <Button
              onClick={handleUnlink}
              disabled={
                isUnlinking || !selectedStatus || eligibleOrders.length === 0
              }
              className="bg-amber-600 hover:bg-amber-700 text-white min-w-[140px]"
            >
              {isUnlinking ? "Unlinking..." : "Unlink from Courier"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
