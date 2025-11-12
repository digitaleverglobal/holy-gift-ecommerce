"use client";

import {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
  FieldErrors,
} from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { OrderFormData } from "../types/order-form";
import { CouponSelector } from "./CouponSelector";

interface OrderSummaryCardProps {
  register: UseFormRegister<OrderFormData>;
  setValue: UseFormSetValue<OrderFormData>;
  watch: UseFormWatch<OrderFormData>;
  errors: FieldErrors<OrderFormData>;
  calculateTotals: () => void;
  fieldsLength: number;
}

export default function OrderSummaryCard({
  register,
  setValue,
  watch,
  errors,
  calculateTotals,
  fieldsLength,
}: OrderSummaryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Order Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="date">Date *</Label>
          <Input id="date" type="date" className="mt-2" {...register("date")} />
          {errors.date && (
            <p className="text-sm text-destructive mt-1">
              {errors.date.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="referenceNo">Reference No</Label>
          <Input
            id="referenceNo"
            placeholder="REF-001"
            className="mt-2"
            {...register("referenceNo")}
          />
          {errors.referenceNo && (
            <p className="text-sm text-destructive mt-1">
              {errors.referenceNo.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Subtotal</Label>
          <div className="text-lg font-semibold">
            ৳{(watch("subtotal") || 0).toFixed(2)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Label htmlFor="discountAmount">Discount/Less</Label>
            <Input
              id="discountAmount"
              type="number"
              min="0"
              placeholder="0"
              className="mt-2"
              {...register("discountAmount", {
                valueAsNumber: true,
                onChange: () => calculateTotals(),
              })}
            />
            {errors.discountAmount && (
              <p className="text-sm text-destructive mt-1">
                {errors.discountAmount.message}
              </p>
            )}
          </div>
          <div className="w-20">
            <Label className="invisible">Type</Label>
            <Select
              onValueChange={(value) => {
                setValue("discountType", value as "amount" | "percentage");
                calculateTotals();
              }}
              defaultValue={watch("discountType")}
            >
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="amount">৳</SelectItem>
                <SelectItem value="percentage">%</SelectItem>
              </SelectContent>
            </Select>
            {errors.discountType && (
              <p className="text-sm text-destructive mt-1">
                {errors.discountType.message}
              </p>
            )}
          </div>
        </div>

        {/* Coupon Section */}
        <div className="space-y-2">
          <CouponSelector
            selectedCoupon={
              watch("couponCode")
                ? {
                    _id: "temp-id",
                    coupon_code: watch("couponCode") || "",
                    description: "",
                    maximum_use: 1,
                    discount_type:
                      (watch("couponType") as "percentage" | "amount") ||
                      "amount",
                    coupon_amount: watch("couponAmount") || 0,
                    expiry_date: new Date().toISOString(),
                    used_count: 0,
                    status: "active" as const,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  }
                : null
            }
            onCouponSelect={(coupon) => {
              if (coupon) {
                setValue("couponCode", coupon.coupon_code);
                setValue("couponAmount", coupon.coupon_amount);
                setValue("couponType", coupon.discount_type);
              } else {
                setValue("couponCode", "");
                setValue("couponAmount", 0);
                setValue("couponType", "amount");
              }
              calculateTotals();
            }}
            subtotal={watch("subtotal") || 0}
          />
          {watch("couponCode") && (
            <div className="text-sm text-green-600 bg-green-50 p-2 rounded">
              Coupon "{watch("couponCode")}" applied:
              {watch("couponType") === "percentage"
                ? ` ${watch("couponAmount")}% off`
                : ` ৳${watch("couponAmount")} off`}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>After Discount</Label>
          <div className="text-lg font-semibold">
            ৳{(watch("afterDiscount") || 0).toFixed(2)}
          </div>
        </div>

        <div>
          <Label htmlFor="shipping">Shipping</Label>
          <Input
            id="shipping"
            type="number"
            min="0"
            placeholder="0"
            className="mt-2"
            {...register("shipping", {
              valueAsNumber: true,
              onChange: () => calculateTotals(),
            })}
          />
          {errors.shipping && (
            <p className="text-sm text-destructive mt-1">
              {errors.shipping.message}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t">
          <Label>Grand Total</Label>
          <div className="text-2xl font-bold text-primary">
            ৳{(watch("grandTotal") || 0).toFixed(2)}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Due Amount</Label>
          <div className="text-lg font-semibold text-orange-600">
            ৳{(watch("due") || 0).toFixed(2)}
          </div>
        </div>

        <div>
          <Label htmlFor="courierChargedToMe">Courier Charged to Me</Label>
          <Input
            id="courierChargedToMe"
            type="number"
            min="0"
            placeholder="0"
            className="mt-2"
            {...register("courierChargedToMe", {
              valueAsNumber: true,
              onChange: () => calculateTotals(),
            })}
          />
          {errors.courierChargedToMe && (
            <p className="text-sm text-destructive mt-1">
              {errors.courierChargedToMe.message}
            </p>
          )}
        </div>

        {/* Validation Messages */}
        <div className="space-y-2 pt-4 border-t">
          <p className="text-sm text-muted-foreground bg-muted/30 px-4 py-2 rounded-lg border border-border/50">
            <strong>Required Fields:</strong> Fields marked with * are mandatory
            to complete the order.
          </p>

          {(fieldsLength === 0 ||
            !watch("mobile") ||
            !watch("name") ||
            !watch("address") ||
            !watch("orderStatus")) && (
            <p className="text-sm text-amber-600 bg-amber-50 px-4 py-2 rounded-lg border border-amber-200">
              <strong>Incomplete Form:</strong> Please fill all required fields
              and add at least one product.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
