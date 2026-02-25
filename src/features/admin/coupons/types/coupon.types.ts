import mongoose, { type Document } from "mongoose";

export type ApplicableType = "all" | "products" | "categories";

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
  applicable_type: ApplicableType;
  applicable_products: mongoose.Types.ObjectId[];
  applicable_categories: mongoose.Types.ObjectId[];
  // Exclusion fields - coupon will NOT apply to these categories/brands
  excluded_categories?: mongoose.Types.ObjectId[];
  excluded_brands?: mongoose.Types.ObjectId[];
  minimum_purchase?: number; // Minimum subtotal required to apply coupon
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
  applicable_type: ApplicableType;
  applicable_products: string[];
  applicable_categories: string[];
  excluded_categories?: string[];
  excluded_brands?: string[];
  minimum_purchase?: number; // Minimum subtotal required to apply coupon
  created_at: string;
  updated_at: string;
}

// Cart item for coupon validation
export interface CartItem {
  product_id: string;
  product_name?: string;
  category_id?: string;
  category_ids?: string[]; // For hierarchical categories
  brand_id?: string; // Brand ID for exclusion check
  quantity: number;
  price: number;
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
    minimum_purchase?: number; // Minimum subtotal required to apply coupon
  };
  eligible_items?: CartItem[];
  eligible_subtotal?: number;
  non_eligible_subtotal?: number;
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
  applicable_type: ApplicableType;
  isExpiringSoon?: boolean; // expires within 7 days
  usageRemaining?: number; // maximum_use - used_count
}
