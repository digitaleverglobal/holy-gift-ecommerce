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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Percent, DollarSign, Edit, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

import { toast } from "sonner";
import {
  Coupon,
  updateCoupon,
  UpdateCouponData,
} from "../lib/api/couponServices";

const couponValidationSchema = z.object({
  coupon_code: z
    .string()
    .min(3, "Coupon code must be at least 3 characters")
    .max(20, "Coupon code must be less than 20 characters")
    .regex(
      /^[A-Z0-9]+$/,
      "Coupon code must contain only uppercase letters and numbers"
    ),
  description: z.string().min(1, "Description is required"),
  maximum_use: z.number().min(0, "Maximum use must be 0 or greater"),
  discount_type: z.enum(["percentage", "amount"]),
  coupon_amount: z.number().min(0.01, "Coupon amount must be greater than 0"),
  expiry_date: z.date(),
});

type CouponInput = z.infer<typeof couponValidationSchema>;

interface EditCouponDialogProps {
  coupon: Coupon | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditCouponDialog({
  coupon,
  open,
  onOpenChange,
  onSuccess,
}: EditCouponDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CouponInput>({
    resolver: zodResolver(couponValidationSchema),
    defaultValues: {
      coupon_code: "",
      description: "",
      maximum_use: 1,
      discount_type: "percentage",
      coupon_amount: 0,
    },
  });

  const watchDiscountType = form.watch("discount_type");

  // Update form when coupon changes
  useEffect(() => {
    if (coupon) {
      form.reset({
        coupon_code: coupon.coupon_code,
        description: coupon.description,
        maximum_use: coupon.maximum_use,
        discount_type: coupon.discount_type,
        coupon_amount: coupon.coupon_amount,
        expiry_date: new Date(coupon.expiry_date),
      });
    }
  }, [coupon, form]);

  const handleSubmit = async (data: CouponInput) => {
    if (!coupon) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateCouponData = {
        ...data,
        coupon_code: data.coupon_code.toUpperCase(),
        expiry_date: data.expiry_date.toISOString(),
      };

      const response = await updateCoupon(coupon._id, updateData);

      if (response.success) {
        toast.success("Coupon updated successfully");
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error("Failed to update coupon");
      }
    } catch (error: any) {
      console.error("Error updating coupon:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to update coupon"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!coupon) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg">
              <Edit className="h-6 w-6 text-blue-600" />
            </div>
            Edit Coupon
          </DialogTitle>
          <DialogDescription>Update the coupon information</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="coupon_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coupon Code *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., SAVE20"
                        {...field}
                        onChange={(e) =>
                          field.onChange(e.target.value.toUpperCase())
                        }
                        className="font-mono"
                      />
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="maximum_use"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maximum Uses *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="100"
                        min="0"
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number.parseInt(e.target.value) || 0)
                        }
                      />
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what this coupon offers..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="discount_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select discount type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="percentage">
                          <div className="flex items-center gap-2">
                            <Percent className="h-4 w-4" />
                            Percentage
                          </div>
                        </SelectItem>
                        <SelectItem value="amount">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4" />
                            Fixed Amount
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="coupon_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {watchDiscountType === "percentage"
                        ? "Percentage (%)"
                        : "Amount ($)"}{" "}
                      *
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={
                          watchDiscountType === "percentage" ? "20" : "50"
                        }
                        min="0"
                        max={
                          watchDiscountType === "percentage" ? "100" : undefined
                        }
                        step={watchDiscountType === "percentage" ? "1" : "0.01"}
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number.parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    {/* <FormDescription>
                      {watchDiscountType === "percentage"
                        ? "Percentage discount (1-100%)"
                        : "Fixed amount discount"}
                    </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="expiry_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Expiry Date *</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    Date when this coupon will expire
                  </FormDescription>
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
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Updating..." : "Update Coupon"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
