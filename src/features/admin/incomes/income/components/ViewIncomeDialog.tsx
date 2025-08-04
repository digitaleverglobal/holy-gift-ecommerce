"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, DollarSign, FileText, Hash, Clock } from "lucide-react";

interface Income {
  _id: number;
  income_date: string;
  amount: number;
  purpose: number;
  income_note: string;
  created_at: string;
  updated_at: string;
}

interface IncomePurpose {
  _id: number;
  purpose: string;
  created_at: string;
  updated_at: string;
}

interface ViewIncomeDialogProps {
  income: Income | null;
  incomePurposes: IncomePurpose[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewIncomeDialog({
  income,
  incomePurposes,
  open,
  onOpenChange,
}: ViewIncomeDialogProps) {
  if (!income) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const getPurposeName = (purposeId: number) => {
    const purpose = incomePurposes.find((p) => p._id === purposeId);
    return purpose?.purpose || "Unknown";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            Income Details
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
                variant="default"
                className="text-lg px-3 py-1 font-mono bg-green-600 hover:bg-green-700"
              >
                {formatCurrency(income.amount)}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Income Date
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(income.income_date).toLocaleDateString("en-US", {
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
                {getPurposeName(income.purpose)}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Income ID
              </div>
              <Badge variant="outline" className="font-mono">
                #{income._id}
              </Badge>
            </div>
          </div>

          {/* Note */}
          {income.income_note && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Note</h4>
              <div className="p-3 border rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {income.income_note}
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
                  {new Date(income.created_at).toLocaleDateString("en-US", {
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
                  {new Date(income.updated_at).toLocaleDateString("en-US", {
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
