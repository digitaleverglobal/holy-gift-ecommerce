"use client";

import type React from "react";

import { useState, useEffect } from "react";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Percent, DollarSign, Edit } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Coupon {
  _id: number;
  coupon_code: string;
  description: string;
  maximum_use: number;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: string;
  created_at: string;
  updated_at: string;
}

interface EditCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  coupon: Coupon;
  onEdit: (coupon: Coupon) => void;
}

export function EditCouponModal({
  isOpen,
  onClose,
  coupon,
  onEdit,
}: EditCouponModalProps) {
  const [formData, setFormData] = useState({
    coupon_code: "",
    description: "",
    maximum_use: "",
    discount_type: "percentage" as "percentage" | "amount",
    coupon_amount: "",
    expiry_date: undefined as Date | undefined,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (coupon && isOpen) {
      setFormData({
        coupon_code: coupon.coupon_code,
        description: coupon.description,
        maximum_use: coupon.maximum_use.toString(),
        discount_type: coupon.discount_type,
        coupon_amount: coupon.coupon_amount.toString(),
        expiry_date: new Date(coupon.expiry_date),
      });
    }
  }, [coupon, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.coupon_code.trim()) {
      newErrors.coupon_code = "Coupon code is required";
    } else if (formData.coupon_code.length < 3) {
      newErrors.coupon_code = "Coupon code must be at least 3 characters";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (!formData.maximum_use || Number.parseInt(formData.maximum_use) < 0) {
      newErrors.maximum_use = "Maximum use must be 0 or greater";
    }

    if (
      !formData.coupon_amount ||
      Number.parseFloat(formData.coupon_amount) <= 0
    ) {
      newErrors.coupon_amount = "Coupon amount must be greater than 0";
    } else if (
      formData.discount_type === "percentage" &&
      Number.parseFloat(formData.coupon_amount) > 100
    ) {
      newErrors.coupon_amount = "Percentage cannot exceed 100%";
    }

    if (!formData.expiry_date) {
      newErrors.expiry_date = "Expiry date is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const updatedCoupon: Coupon = {
        ...coupon,
        coupon_code: formData.coupon_code.toUpperCase(),
        description: formData.description,
        maximum_use: Number.parseInt(formData.maximum_use),
        discount_type: formData.discount_type,
        coupon_amount: Number.parseFloat(formData.coupon_amount),
        expiry_date: formData.expiry_date!.toISOString(),
      };

      onEdit(updatedCoupon);
      handleClose();
    } catch (error) {
      console.error("Error updating coupon:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg">
              <Edit className="h-6 w-6 text-blue-600" />
            </div>
            Edit Coupon
          </DialogTitle>
          <DialogDescription>Update the coupon information</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="coupon_code">Coupon Code *</Label>
              <Input
                id="coupon_code"
                placeholder="e.g., SAVE20"
                value={formData.coupon_code}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    coupon_code: e.target.value.toUpperCase(),
                  })
                }
                className={cn(
                  "font-mono",
                  errors.coupon_code && "border-red-500"
                )}
              />
              {errors.coupon_code && (
                <p className="text-sm text-red-500">{errors.coupon_code}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="maximum_use">Maximum Uses *</Label>
              <Input
                id="maximum_use"
                type="number"
                placeholder="100"
                min="0"
                value={formData.maximum_use}
                onChange={(e) =>
                  setFormData({ ...formData, maximum_use: e.target.value })
                }
                className={errors.maximum_use ? "border-red-500" : ""}
              />
              {errors.maximum_use && (
                <p className="text-sm text-red-500">{errors.maximum_use}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe what this coupon offers..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className={errors.description ? "border-red-500" : ""}
              rows={3}
            />
            {errors.description && (
              <p className="text-sm text-red-500">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Discount Type *</Label>
              <Select
                value={formData.discount_type}
                onValueChange={(value: "percentage" | "amount") =>
                  setFormData({ ...formData, discount_type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="coupon_amount">
                {formData.discount_type === "percentage"
                  ? "Percentage (%)"
                  : "Amount ($)"}{" "}
                *
              </Label>
              <Input
                id="coupon_amount"
                type="number"
                placeholder={
                  formData.discount_type === "percentage" ? "20" : "50"
                }
                min="0"
                max={
                  formData.discount_type === "percentage" ? "100" : undefined
                }
                step={formData.discount_type === "percentage" ? "1" : "0.01"}
                value={formData.coupon_amount}
                onChange={(e) =>
                  setFormData({ ...formData, coupon_amount: e.target.value })
                }
                className={errors.coupon_amount ? "border-red-500" : ""}
              />
              {errors.coupon_amount && (
                <p className="text-sm text-red-500">{errors.coupon_amount}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Expiry Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !formData.expiry_date && "text-muted-foreground",
                    errors.expiry_date && "border-red-500"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formData.expiry_date
                    ? format(formData.expiry_date, "PPP")
                    : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={formData.expiry_date}
                  onSelect={(date) =>
                    setFormData({ ...formData, expiry_date: date })
                  }
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {errors.expiry_date && (
              <p className="text-sm text-red-500">{errors.expiry_date}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
            >
              {isSubmitting ? "Updating..." : "Update Coupon"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
