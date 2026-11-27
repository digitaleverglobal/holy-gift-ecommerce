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

import { useSession } from "next-auth/react";
import { OrderFormData } from "../types/order-form";
import { CouponSelector } from "./CouponSelector";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { useUserPermissionsStore } from "@/store/user-permission-store";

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
  // Applying an order-level discount needs ORDER_DISCOUNT_OPTION, same code
  // the discount-request flow is keyed on. Superadmin bypasses.
  const { data: session } = useSession();
  const { permissionsMap } = useUserPermissionsStore();
  const canApplyDiscount =
    session?.user?.role === "superadmin" ||
    session?.user?.role === "masteradmin" ||
    permissionsMap[PERMISSIONS.ORDER.DISCOUNT_OPTION] === true;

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

        {/* Price Breakdown Section */}
        <div className="space-y-3 pt-2 border-t-2 border-dashed">
          {/* Subtotal */}
          <div className="flex justify-between items-center bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🛒</span>
              <span className="text-sm font-medium text-gray-700">
                Subtotal
              </span>
            </div>
            <div className="text-xl font-bold text-blue-700">
              ৳{(watch("subtotal") || 0).toFixed(2)}
            </div>
          </div>

          {/* Discount Section */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <Label htmlFor="discountAmount" className="text-xs">
                  💸 Discount/Less
                </Label>
                <Input
                  id="discountAmount"
                  type="number"
                  min="0"
                  placeholder="0"
                  className="mt-1"
                  disabled={!canApplyDiscount}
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
                {!canApplyDiscount && (
                  <p className="text-xs text-muted-foreground mt-1">
                    You don't have permission to apply a discount
                  </p>
                )}
              </div>
              <div className="w-20">
                <Label className="text-xs">Type</Label>
                <Select
                  onValueChange={(value) => {
                    setValue("discountType", value as "amount" | "percentage");
                    calculateTotals();
                  }}
                  defaultValue={watch("discountType")}
                  disabled={!canApplyDiscount}
                >
                  <SelectTrigger
                    className="mt-1 w-full"
                    disabled={!canApplyDiscount}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="amount">৳</SelectItem>
                    <SelectItem value="percentage">%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Show discount amount if applied */}
            {(watch("discountAmount") || 0) > 0 && (
              <div className="flex justify-between items-center bg-red-50 p-2 rounded border border-red-200">
                <span className="text-xs text-red-700 flex items-center gap-1">
                  <span>🔻</span>
                  Discount Applied
                </span>
                <span className="text-sm font-semibold text-red-600">
                  - ৳
                  {watch("discountType") === "percentage"
                    ? (
                        ((watch("subtotal") || 0) *
                          (watch("discountAmount") || 0)) /
                        100
                      ).toFixed(2)
                    : (watch("discountAmount") || 0).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Coupon Section */}
          <div className="space-y-2">
            <Label className="text-xs">🎟️ Coupon Code</Label>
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
                      applicable_type: "all",
                      applicable_products: [],
                      applicable_categories: [],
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
          </div>

          {/* Coupon Applied Display */}
          {watch("couponCode") && (watch("couponAmount") || 0) > 0 && (
            <div className="flex justify-between items-center bg-green-50 px-2.5 py-1   rounded-lg border border-green-200">
              <div className="flex items-center gap-2">
                <span className="text-base">🎁</span>
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-green-700">
                    {watch("couponCode")}
                  </span>
                  <span className="text-[10px] text-green-600">
                    {watch("couponType") === "percentage"
                      ? `${watch("couponAmount")}% off`
                      : `৳${watch("couponAmount")} off`}
                  </span>
                </div>
              </div>
              <span className="text-sm font-semibold text-green-600">
                - ৳
                {watch("couponType") === "percentage"
                  ? (
                      (((watch("subtotal") || 0) -
                        (watch("discountType") === "percentage"
                          ? ((watch("subtotal") || 0) *
                              (watch("discountAmount") || 0)) /
                            100
                          : watch("discountAmount") || 0)) *
                        (watch("couponAmount") || 0)) /
                      100
                    ).toFixed(2)
                  : (watch("couponAmount") || 0).toFixed(2)}
              </span>
            </div>
          )}

          {/* After Discount */}
          {((watch("discountAmount") || 0) > 0 || watch("couponCode")) && (
            <div className="flex justify-between items-center bg-purple-50 p-3 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2">
                <span className="text-xl">💰</span>
                <span className="text-sm font-medium text-gray-700">
                  After Discount
                </span>
              </div>
              <div className="text-lg font-bold text-purple-700">
                ৳{(watch("afterDiscount") || 0).toFixed(2)}
              </div>
            </div>
          )}

          {/* Shipping */}
          <div className="space-y-2">
            <Label htmlFor="shipping" className="text-xs">
              🚚 Shipping Charge
            </Label>
            <Input
              id="shipping"
              type="number"
              min="0"
              placeholder="0"
              className="mt-1"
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
            {(watch("shipping") || 0) > 0 && (
              <div className="flex justify-between items-center bg-orange-50 p-2 rounded border border-orange-200">
                <span className="text-xs text-orange-700">Shipping Cost</span>
                <span className="text-sm font-semibold text-orange-600">
                  + ৳{(watch("shipping") || 0).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Courier Charged to Me */}
          <div className="space-y-2">
            <Label htmlFor="courierChargedToMe" className="text-xs">
              📦 Courier Charged to Me
            </Label>
            <Input
              id="courierChargedToMe"
              type="number"
              min="0"
              placeholder="0"
              className="mt-1"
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
            {(watch("courierChargedToMe") || 0) > 0 && (
              <div className="flex justify-between items-center bg-yellow-50 p-2 rounded border border-yellow-200">
                <span className="text-xs text-yellow-700">Courier Fee</span>
                <span className="text-sm font-semibold text-yellow-600">
                  + ৳{(watch("courierChargedToMe") || 0).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Grand Total - Show actual final amount after all discounts */}
          <div className="flex justify-between items-center bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-2 rounded-lg shadow-md border-2 border-green-600">
            <div className="flex items-center gap-2">
              <span className="text-2xl">💵</span>
              <span className="text-base font-bold text-white">
                Grand Total
              </span>
            </div>
            <div className="text-xl font-bold text-white">
              ৳
              {(
                (watch("afterDiscount") || 0) +
                (watch("shipping") || 0) +
                (watch("courierChargedToMe") || 0)
              ).toFixed(2)}
            </div>
          </div>

          {/* Due Amount */}
          <div className="flex justify-between items-center bg-amber-50 px-3 py-1 rounded-lg border-2 border-amber-300">
            <div className="flex items-center gap-2">
              <span className="text-xl">⏳</span>
              <span className="text-sm font-semibold text-gray-700">
                Due Amount
              </span>
            </div>
            <div className="text-xl font-bold text-amber-600">
              ৳
              {(
                (watch("afterDiscount") || 0) +
                (watch("shipping") || 0) +
                (watch("courierChargedToMe") || 0) -
                (watch("advancePayment") || 0)
              ).toFixed(2)}
            </div>
          </div>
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
