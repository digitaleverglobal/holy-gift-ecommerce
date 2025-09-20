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
import { CalendarIcon, Percent, DollarSign, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { createCoupon, CreateCouponData } from "../lib/api/couponServices";

const couponValidationSchema = z
  .object({
    coupon_code: z
      .string()
      .min(3, "Coupon code must be at least 3 characters")
      .max(20, "Coupon code must be less than 20 characters")
      .regex(
        /^[A-Z0-9]+$/,
        "Coupon code must contain only uppercase letters and numbers"
      ),
    description: z.string().min(1, "Description is required"),
    maximum_use: z.number().min(1, "Maximum use must be at least 1"),
    discount_type: z.enum(["percentage", "amount"]),
    coupon_amount: z.number().min(0.01, "Coupon amount must be greater than 0"),
    expiry_date: z.date(),
  })
  .refine(
    (data) => {
      if (data.discount_type === "percentage") {
        return data.coupon_amount <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["coupon_amount"],
    }
  );

type CouponInput = z.infer<typeof couponValidationSchema>;

interface AddCouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AddCouponDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddCouponDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CouponInput>({
    resolver: zodResolver(couponValidationSchema),
    defaultValues: {
      coupon_code: "",
      description: "",
      maximum_use: 1,
      discount_type: "percentage",
      coupon_amount: undefined,
    },
  });

  const watchDiscountType = form.watch("discount_type");

  const handleSubmit = async (data: CouponInput) => {
    setIsSubmitting(true);
    try {
      const couponData: CreateCouponData = {
        ...data,
        coupon_code: data.coupon_code.toUpperCase(),
        expiry_date: data.expiry_date.toISOString(),
      };

      const response = await createCoupon(couponData);

      if (response.success) {
        toast.success("Coupon created successfully");
        form.reset();
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error("Failed to create coupon");
      }
    } catch (error: any) {
      console.error("Error creating coupon:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to create coupon"
      );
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg">
              <Percent className="h-6 w-6 text-purple-600" />
            </div>
            Add New Coupon
          </DialogTitle>
          <DialogDescription>
            Create a new discount coupon for your customers
          </DialogDescription>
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
                    {/* <FormDescription>
                      Unique code customers will use
                    </FormDescription> */}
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
                        min="1"
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number.parseInt(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    {/* <FormDescription>
                      Total number of times this coupon can be used
                    </FormDescription> */}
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
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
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
                        : "Amount (৳)"}{" "}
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
                        value={field.value || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "") {
                            field.onChange(undefined);
                          } else {
                            const numValue = Number.parseFloat(value);
                            field.onChange(
                              isNaN(numValue) ? undefined : numValue
                            );
                          }
                        }}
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
                        disabled={(date) => date <= new Date()}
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
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Creating..." : "Create Coupon"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
