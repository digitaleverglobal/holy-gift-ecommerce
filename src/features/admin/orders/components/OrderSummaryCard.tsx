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
import { Checkbox } from "@/components/ui/checkbox";
import { OrderFormData } from "../types/order-form";

interface OrderSummaryCardProps {
  register: UseFormRegister<OrderFormData>;
  setValue: UseFormSetValue<OrderFormData>;
  watch: UseFormWatch<OrderFormData>;
  errors: FieldErrors<OrderFormData>;
  calculateTotals: () => void;
}

export default function OrderSummaryCard({
  register,
  setValue,
  watch,
  errors,
  calculateTotals,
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

        <div>
          <Label htmlFor="advancePayment">Advance Payment</Label>
          <Input
            id="advancePayment"
            type="number"
            min="0"
            placeholder="0"
            className="mt-2"
            {...register("advancePayment", {
              valueAsNumber: true,
              onChange: () => calculateTotals(),
            })}
          />
          {errors.advancePayment && (
            <p className="text-sm text-destructive mt-1">
              {errors.advancePayment.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Due Amount</Label>
          <div className="text-lg font-semibold text-orange-600">
            ৳{(watch("due") || 0).toFixed(2)}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Checkbox
            id="courierChargedToMe"
            checked={watch("courierChargedToMe")}
            onCheckedChange={(checked) =>
              setValue("courierChargedToMe", checked === true)
            }
          />
          <Label htmlFor="courierChargedToMe" className="text-sm font-normal">
            Courier Charged to Me
          </Label>
          {errors.courierChargedToMe && (
            <p className="text-sm text-destructive mt-1">
              {errors.courierChargedToMe.message}
            </p>
          )}
        </div>

        <Button type="button" variant="outline" className="w-full">
          Apply Coupon
        </Button>
      </CardContent>
    </Card>
  );
}
