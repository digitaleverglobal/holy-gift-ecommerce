"use client";

import { useState } from "react";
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
import { Calendar, DollarSign, FileText, User } from "lucide-react";
import { mockSuppliers } from "../../mockdata/mock-data";

const paymentHistorySchema = z.object({
  supplierId: z.string().min(1, "Supplier is required"),
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  paymentDate: z.string().min(1, "Payment date is required"),
  paymentMethod: z.enum(["cash", "bank_transfer", "check", "card"], {
    error: "Payment method is required",
  }),
  reference: z.string().optional(),
  note: z.string().optional(),
});

type PaymentHistoryFormData = z.infer<typeof paymentHistorySchema>;

interface AddPaymentHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: PaymentHistoryFormData) => void;
}

export function AddPaymentHistoryDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddPaymentHistoryDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PaymentHistoryFormData>({
    resolver: zodResolver(paymentHistorySchema),
    defaultValues: {
      supplierId: "",
      amount: 0,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: "cash",
      reference: "",
      note: "",
    },
  });

  const handleSubmit = async (data: PaymentHistoryFormData) => {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      form.reset();
      onOpenChange(false);
    } catch (error) {
      console.error("Error adding payment history:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
              <DollarSign className="h-6 w-6 text-primary" />
            </div>
            Add Payment History
          </DialogTitle>
          <DialogDescription>
            Record a new payment made to a supplier. All fields marked with *
            are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Supplier Selection */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Supplier*
              </Label>
              <Select
                onValueChange={(value) => form.setValue("supplierId", value)}
                value={form.watch("supplierId")}
              >
                <SelectTrigger className="h-12 border-2 focus:border-primary/50">
                  <SelectValue placeholder="Select supplier..." />
                </SelectTrigger>
                <SelectContent>
                  {mockSuppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{supplier.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {supplier.email}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.supplierId && (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.supplierId.message}
                </p>
              )}
            </div>

            {/* Payment Amount */}
            <div className="space-y-2">
              <Label className="text-base font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" />
                Amount*
              </Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="h-12 border-2 focus:border-primary/50"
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
                className="h-12 border-2 focus:border-primary/50"
                {...form.register("paymentDate")}
              />
              {form.formState.errors.paymentDate && (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.paymentDate.message}
                </p>
              )}
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <Label className="text-base font-medium">Payment Method*</Label>
              <Select
                onValueChange={(value) =>
                  form.setValue("paymentMethod", value as any)
                }
                value={form.watch("paymentMethod")}
              >
                <SelectTrigger className="h-12 border-2 focus:border-primary/50">
                  <SelectValue placeholder="Select payment method..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.paymentMethod && (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.paymentMethod.message}
                </p>
              )}
            </div>
          </div>

          {/* Reference Number */}
          <div className="space-y-2">
            <Label className="text-base font-medium flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Reference Number
            </Label>
            <Input
              className="h-12 border-2 focus:border-primary/50"
              placeholder="Enter reference number (optional)..."
              {...form.register("reference")}
            />
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label className="text-base font-medium">Note</Label>
            <Textarea
              className="min-h-20 border-2 focus:border-primary/50 resize-none"
              placeholder="Enter any additional notes (optional)..."
              {...form.register("note")}
              rows={3}
            />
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
              {isSubmitting ? "Adding..." : "Add Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
