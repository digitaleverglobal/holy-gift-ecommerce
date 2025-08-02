"use client";

import { useState, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

// Validation schema for supplier - keep all as strings for form inputs
const supplierValidationSchema = z.object({
  name: z
    .string()
    .min(1, "Supplier name is required")
    .max(100, "Name must be less than 100 characters"),
  email: z.string().email("Invalid email address"),
  address: z
    .string()
    .min(1, "Address is required")
    .max(200, "Address must be less than 200 characters"),
  phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
  previous_due: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format")
    .refine(
      (val) => Number.parseFloat(val) >= 0,
      "Previous due cannot be negative"
    ),
});

type SupplierInput = z.infer<typeof supplierValidationSchema>;

interface Supplier {
  _id: number;
  name: string;
  email: string;
  address: string;
  phone: number;
  previous_due: number;
  created_at: string;
  updated_at: string;
}

interface EditSupplierDialogProps {
  supplier: Supplier | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: SupplierInput & { _id: number }) => void;
}

export function EditSupplierDialog({
  supplier,
  open,
  onOpenChange,
  onSubmit,
}: EditSupplierDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update the form defaultValues
  const form = useForm<SupplierInput>({
    resolver: zodResolver(supplierValidationSchema),
    defaultValues: {
      name: "",
      email: "",
      address: "",
      phone: "",
      previous_due: "0",
    },
  });

  // Update the useEffect to properly set string values
  useEffect(() => {
    if (supplier) {
      form.reset({
        name: supplier.name,
        email: supplier.email,
        address: supplier.address,
        phone: supplier.phone.toString(),
        previous_due: supplier.previous_due.toString(),
      });
    }
  }, [supplier, form]);

  // Update the handleSubmit function to transform data before sending
  const handleSubmit = async (data: SupplierInput) => {
    if (!supplier) return;

    setIsSubmitting(true);
    try {
      // Keep phone and previous_due as strings to match expected type
      const transformedData = {
        _id: supplier._id,
        name: data.name,
        email: data.email,
        address: data.address,
        phone: data.phone,
        previous_due: data.previous_due,
      };

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log("Updated supplier data:", transformedData);
      onSubmit(transformedData);
    } catch (error) {
      console.error("Error updating supplier:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!supplier) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle>Edit Supplier</DialogTitle>
          <DialogDescription>
            Update the supplier information. Changes will be saved immediately.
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
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supplier Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter supplier name"
                        {...field}
                        className="cursor-pointer"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address *</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="supplier@example.com"
                        {...field}
                        className="cursor-pointer"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number *</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        placeholder="1234567890"
                        {...field}
                        onChange={(e) =>
                          field.onChange(e.target.value.replace(/\D/g, ""))
                        }
                        className="cursor-pointer"
                      />
                    </FormControl>
                    <FormDescription>
                      Enter 10-digit phone number
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="previous_due"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Previous Due Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...field}
                        className="cursor-pointer"
                      />
                    </FormControl>
                    <FormDescription>
                      Outstanding amount owed to this supplier
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter complete address including city, state, and postal code"
                      className="resize-none cursor-pointer"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Updating..." : "Update Supplier"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
