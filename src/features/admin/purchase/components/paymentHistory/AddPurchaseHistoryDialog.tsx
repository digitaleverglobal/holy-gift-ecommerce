"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { mockPurchases } from "../../mockdata/mockPurchases";

// Validation schema for purchase history
const purchaseHistorySchema = z.object({
  purchase_id: z.string().min(1, "Please select a purchase"),
  payment_amount: z
    .string()
    .min(1, "Payment amount is required")
    .refine(
      (val) => !isNaN(Number(val)) && Number(val) > 0,
      "Must be a valid positive number"
    ),
  payment_date: z.date(),
  payment_method: z.enum(["cash", "bank", "card", "cheque"], {
    error: "Please select a payment method",
  }),
  reference_number: z.string().optional(),
  note: z.string().optional(),
});

type PurchaseHistoryInput = z.infer<typeof purchaseHistorySchema>;

interface AddPurchaseHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => void;
}

export function AddPurchaseHistoryDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddPurchaseHistoryDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PurchaseHistoryInput>({
    resolver: zodResolver(purchaseHistorySchema),
    defaultValues: {
      purchase_id: "",
      payment_amount: "",
      payment_date: new Date(),
      payment_method: "cash",
      reference_number: "",
      note: "",
    },
  });

  const handleSubmit = async (data: PurchaseHistoryInput) => {
    setIsSubmitting(true);

    try {
      // Find the selected purchase
      const selectedPurchase = mockPurchases.find(
        (p) => p._id === data.purchase_id
      );

      // Create the payment history data
      const paymentHistoryData = {
        _id: Date.now().toString(),
        purchase_id: data.purchase_id,
        purchase_invoice: selectedPurchase?.invoice_number || "",
        supplier_name: selectedPurchase?.supplier.name || "",
        payment_amount: Number(data.payment_amount),
        payment_date: format(data.payment_date, "yyyy-MM-dd"),
        payment_method: data.payment_method,
        reference_number: data.reference_number || undefined,
        note: data.note || undefined,
        created_by: "Admin User",
        created_at: new Date().toISOString(),
      };

      // Log the data (in real app, this would be an API call)
      console.log("[v0] Purchase History Data:", paymentHistoryData);

      toast.success("Payment history added successfully");
      form.reset();
      onSubmit(paymentHistoryData);
    } catch (error: any) {
      console.error("Error adding payment history:", error);
      toast.error("Failed to add payment history");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset();
    }
    onOpenChange(newOpen);
  };

  const selectedPurchase = mockPurchases.find(
    (p) => p._id === form.watch("purchase_id")
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Payment History</DialogTitle>
          <DialogDescription>
            Record a new payment for a purchase order. * marked fields are
            required.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="purchase_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purchase Order *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select purchase order" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mockPurchases.map((purchase) => (
                          <SelectItem
                            key={purchase._id}
                            value={purchase._id}
                            className="cursor-pointer"
                          >
                            {purchase.invoice_number} - {purchase.supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Select the purchase order for this payment
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="payment_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Amount *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        className="cursor-pointer"
                      />
                    </FormControl>
                    {selectedPurchase && (
                      <FormDescription>
                        Due Amount: $
                        {selectedPurchase.supplier_due_now.toFixed(2)}
                      </FormDescription>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="payment_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Payment Date *</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal cursor-pointer",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <Calendar className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>
                      Date when the payment was made
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="payment_method"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="cash" className="cursor-pointer">
                          Cash
                        </SelectItem>
                        <SelectItem value="bank" className="cursor-pointer">
                          Bank Transfer
                        </SelectItem>
                        <SelectItem value="card" className="cursor-pointer">
                          Card
                        </SelectItem>
                        <SelectItem value="cheque" className="cursor-pointer">
                          Cheque
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>How the payment was made</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="reference_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reference Number</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Transaction reference, cheque number, etc."
                      {...field}
                      className="cursor-pointer"
                    />
                  </FormControl>
                  <FormDescription>
                    Optional reference number for the payment
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Additional notes about this payment..."
                      className="resize-none cursor-pointer"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional notes about the payment
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedPurchase && (
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Purchase Details</h4>
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span>Invoice:</span>
                    <span className="font-medium">
                      {selectedPurchase.invoice_number}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Supplier:</span>
                    <span className="font-medium">
                      {selectedPurchase.supplier.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Amount:</span>
                    <span className="font-medium">
                      ${selectedPurchase.grand_total.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Paid Amount:</span>
                    <span className="font-medium">
                      ${selectedPurchase.supplier_paid_amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Due Amount:</span>
                    <span className="font-medium text-red-600">
                      ${selectedPurchase.supplier_due_now.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Adding..." : "Add Payment"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
