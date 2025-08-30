"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Wallet, User, Calendar } from "lucide-react";
import { Supplier } from "../../types/purchase.types";
import { PaymentHistory } from "@/features/admin/paymentHistory/types/paymentHistoryTypes";

interface ViewPaymentHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  history: PaymentHistory | null;
  suppliers: Supplier[];
}

export function ViewPaymentHistoryDialog({
  open,
  onOpenChange,
  history,
  suppliers,
}: ViewPaymentHistoryDialogProps) {
  if (!history) return null;

  // const supplier = suppliers.find((s) => s._id === history.supplier_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
              <Wallet className="h-6 w-6 text-primary" />
            </div>
            View Payment History
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Supplier */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Supplier
              </Label>
              <div className="h-9 flex items-center border-2 rounded-md px-3 bg-muted/50">
                <span className="font-medium">
                  {typeof history.supplier_id === "object" &&
                  "name" in history.supplier_id
                    ? history.supplier_id.name
                    : typeof history.supplier_id === "string"
                    ? history.supplier_id
                    : "N/A"}
                </span>
              </div>
            </div>

            {/* Payment Amount */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <Wallet className="h-4 w-4 text-primary" />
                Amount
              </Label>
              <div className="h-9 flex items-center border-2 rounded-md px-3 bg-muted/50">
                <span className="font-medium">
                  ${history.amount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Payment Date */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Payment Date
              </Label>
              <div className="h-9 flex items-center border-2 rounded-md px-3 bg-muted/50">
                <span className="font-medium">
                  {new Date(history.payment_date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            </div>

            {/* Payment Note */}
            <div className="space-y-2">
              <Label className="text-base font-medium">Payment Note</Label>
              <div className="h-9 border-2 rounded-md px-3  bg-muted/50 flex items-center">
                <span className="font-medium">
                  {history.payment_note || "N/A"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
