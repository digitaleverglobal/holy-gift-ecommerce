"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { POSSession } from "../lib/api/posSessionService";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/formatCurrency";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";

interface ViewSessionModalProps {
  session: POSSession;
  isOpen: boolean;
  onClose: () => void;
}

export function ViewSessionModal({
  session,
  isOpen,
  onClose,
}: ViewSessionModalProps) {
  const calculateDuration = () => {
    if (!session.end_time) return "Ongoing";
    const start = new Date(session.start_time).getTime();
    const end = new Date(session.end_time).getTime();
    const diffMs = end - start;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const calculateVariance = () => {
    if (session.closing_cash === null || session.closing_cash === undefined)
      return null;
    if (
      session.expected_closing_cash === null ||
      session.expected_closing_cash === undefined
    ) {
      return session.closing_cash - session.opening_cash;
    }
    return session.closing_cash - session.expected_closing_cash;
  };

  const variance = calculateVariance();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>POS Session Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Session Info */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Session Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge
                  variant={session.status === "open" ? "default" : "secondary"}
                >
                  {session.status.toUpperCase()}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="font-medium">{calculateDuration()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Opened By</p>
                <p className="font-medium">
                  {typeof session.opened_by === "object" &&
                  session.opened_by?.name
                    ? session.opened_by.name
                    : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Closed By</p>
                <p className="font-medium">
                  {session.closed_by
                    ? typeof session.closed_by === "object" &&
                      session.closed_by?.name
                      ? session.closed_by.name
                      : "N/A"
                    : "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Start Time</p>
                <p className="font-medium">
                  {format(new Date(session.start_time), "PPp")}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">End Time</p>
                <p className="font-medium">
                  {session.end_time
                    ? format(new Date(session.end_time), "PPp")
                    : "-"}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Cash Summary */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Cash Summary</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Opening Cash</p>
                <p className="font-medium text-lg">
                  {formatCurrency(session.opening_cash)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Closing Cash</p>
                <p className="font-medium text-lg">
                  {session.closing_cash !== null &&
                  session.closing_cash !== undefined
                    ? formatCurrency(session.closing_cash)
                    : "-"}
                </p>
              </div>
              {session.expected_closing_cash !== null &&
                session.expected_closing_cash !== undefined && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Expected Closing Cash
                    </p>
                    <p className="font-medium text-lg">
                      {formatCurrency(session.expected_closing_cash)}
                    </p>
                  </div>
                )}
              {variance !== null && (
                <div>
                  <p className="text-sm text-muted-foreground">Variance</p>
                  <p
                    className={`font-medium text-lg ${
                      variance >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {variance >= 0 ? "+" : ""}
                    {formatCurrency(variance)}
                  </p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Sales Summary */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Sales Summary</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total Sales</p>
                <p className="font-medium text-lg">
                  {formatCurrency(session.total_sales || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="font-medium text-lg">
                  {session.total_orders || 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Returns</p>
                <p className="font-medium text-lg">
                  {formatCurrency(session.total_returns || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Cash Payments</p>
                <p className="font-medium text-lg">
                  {formatCurrency(session.cash_payments || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Card Payments</p>
                <p className="font-medium text-lg">
                  {formatCurrency(session.card_payments || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          {session.notes && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">Notes</h3>
                <p className="text-sm text-muted-foreground">{session.notes}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
