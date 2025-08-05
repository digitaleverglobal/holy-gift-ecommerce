import mongoose, { type Document } from "mongoose";

export interface ICoupon extends Document {
  _id: mongoose.Types.ObjectId;
  coupon_code: string;
  description?: string;
  maximum_use: number;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: Date;
  used_count: number;
  status: "active" | "inactive" | "expired";
  created_at: Date;
  updated_at: Date;
}

export interface CouponResponse {
  id: string;
  coupon_code: string;
  description?: string;
  maximum_use: number;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: string;
  used_count: number;
  status: "active" | "inactive" | "expired";
  created_at: string;
  updated_at: string;
}

// Customer-facing coupon validation response
export interface CouponValidationResponse {
  valid: boolean;
  message: string;
  coupon?: {
    id: string;
    coupon_code: string;
    discount_type: "percentage" | "amount";
    coupon_amount: number;
    discount_amount: number;
    description?: string;
    expiry_date: Date;
  };
}

// Frontend coupon display interface
export interface CouponDisplay {
  id: string;
  coupon_code: string;
  description?: string;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: string;
  status: "active" | "inactive" | "expired";
  isExpiringSoon?: boolean; // expires within 7 days
  usageRemaining?: number; // maximum_use - used_count
}
