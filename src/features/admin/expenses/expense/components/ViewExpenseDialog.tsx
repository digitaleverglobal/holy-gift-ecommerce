"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, DollarSign, FileText, Hash, Clock } from "lucide-react";

interface Expense {
  _id: number;
  expense_date: string;
  amount: number;
  purpose: number;
  expense_note: string;
  created_at: string;
  updated_at: string;
}

interface ExpensePurpose {
  _id: number;
  purpose: string;
  created_at: string;
  updated_at: string;
}

interface ViewExpenseDialogProps {
  expense: Expense | null;
  expensePurposes: ExpensePurpose[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewExpenseDialog({
  expense,
  expensePurposes,
  open,
  onOpenChange,
}: ViewExpenseDialogProps) {
  if (!expense) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const getPurposeName = (purposeId: number) => {
    const purpose = expensePurposes.find((p) => p._id === purposeId);
    return purpose?.purpose || "Unknown";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-red-600" />
            Expense Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Amount and Date */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <DollarSign className="h-4 w-4" />
                Amount
              </div>
              <Badge
                variant="destructive"
                className="text-lg px-3 py-1 font-mono"
              >
                {formatCurrency(expense.amount)}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Expense Date
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(expense.expense_date).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>

          {/* Purpose and ID */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <FileText className="h-4 w-4" />
                Purpose
              </div>
              <Badge variant="outline" className="text-sm">
                {getPurposeName(expense.purpose)}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Expense ID
              </div>
              <Badge variant="outline" className="font-mono">
                #{expense._id}
              </Badge>
            </div>
          </div>

          {/* Note */}
          {expense.expense_note && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Note</h4>
              <div className="p-3 border rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {expense.expense_note}
                </p>
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Created
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(expense.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Last Updated
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(expense.updated_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
