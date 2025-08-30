"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, User, Wallet } from "lucide-react";
import { Supplier } from "../../types/purchase.types";
import { PaymentHistory } from "@/features/admin/paymentHistory/types/paymentHistoryTypes";

const paymentHistorySchema = z.object({
  supplier_id: z.string().min(1, "Supplier is required"),
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  payment_date: z.string().min(1, "Payment date is required"),
  payment_note: z.string().optional(),
});

type PaymentHistoryFormData = z.infer<typeof paymentHistorySchema>;

interface EditPaymentHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: PaymentHistoryFormData, id: string) => void;
  history: PaymentHistory | null;
  suppliers: Supplier[];
}

export function EditPaymentHistoryDialog({
  open,
  onOpenChange,
  onSubmit,
  history,
  suppliers,
}: EditPaymentHistoryDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PaymentHistoryFormData>({
    resolver: zodResolver(paymentHistorySchema),
    defaultValues: {
      supplier_id: "",
      amount: 0,
      payment_date: new Date().toISOString().split("T")[0],
      payment_note: "",
    },
  });

  // Reset form when history changes
  useEffect(() => {
    console.log("History prop:", history);
    if (history) {
      const supplierId =
        typeof history.supplier_id === "string"
          ? history.supplier_id
          : history.supplier_id?._id || "";
      form.reset({
        supplier_id: supplierId,
        amount: history.amount,
        payment_date: new Date(history.payment_date)
          .toISOString()
          .split("T")[0],
        payment_note: history.payment_note || "",
      });
      console.log("Form reset with values:", {
        supplier_id: supplierId,
        amount: history.amount,
        payment_date: new Date(history.payment_date)
          .toISOString()
          .split("T")[0],
        payment_note: history.payment_note || "",
      });
    } else {
      form.reset({
        supplier_id: "",
        amount: 0,
        payment_date: new Date().toISOString().split("T")[0],
        payment_note: "",
      });
      console.log("Form reset to default values (history is null)");
    }
  }, [history, form]);

  const handleSubmit = async (data: PaymentHistoryFormData) => {
    if (!history) return;
    setIsSubmitting(true);
    try {
      const payload = {
        ...data,
        payment_date: new Date(data.payment_date).toISOString(),
      };
      console.log("Submitting form with payload:", payload);
      await onSubmit(payload, history._id);
      form.reset();
      onOpenChange(false);
    } catch (error) {
      console.error("Error editing payment history:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // If no history, show a message instead of the form
  if (!history) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
                <Wallet className="h-6 w-6 text-primary" />
              </div>
              Edit Payment History
            </DialogTitle>
            <DialogDescription>
              No payment history selected. Please select a payment record to
              edit.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
              <Wallet className="h-6 w-6 text-primary" />
            </div>
            Edit Payment History
          </DialogTitle>
          <DialogDescription>
            Update the payment details. All fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Supplier Selection */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Supplier*
              </Label>
              <Select
                onValueChange={(value) => {
                  form.setValue("supplier_id", value);
                  console.log("Supplier selected:", value);
                }}
                value={form.watch("supplier_id")}
              >
                <SelectTrigger className="h-12 border-2 focus:border-primary/50 w-full">
                  <SelectValue placeholder="Select supplier..." />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier._id} value={supplier._id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{supplier.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.supplier_id && (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.supplier_id.message}
                </p>
              )}
            </div>

            {/* Payment Amount */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <Wallet className="h-4 w-4 text-primary" />
                Amount*
              </Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="h-9 border-2 focus:border-primary/50"
                placeholder="0.00"
                {...form.register("amount", { valueAsNumber: true })}
              />
              {form.formState.errors.amount && (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.amount.message}
                </p>
              )}
            </div>

            {/* Payment Date */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Payment Date*
              </Label>
              <Input
                type="date"
                className="h-9 border-2 focus:border-primary/50"
                {...form.register("payment_date")}
              />
              {form.formState.errors.payment_date && (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.payment_date.message}
                </p>
              )}
            </div>

            {/* Payment Note */}
            <div className="space-y-2">
              <Label className="text-base font-medium">Payment Note</Label>
              <Textarea
                className="min-h-9 border-2 focus:border-primary/50 resize-none"
                placeholder="Notes (optional)..."
                {...form.register("payment_note")}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
            >
              {isSubmitting ? "Updating..." : "Update Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
