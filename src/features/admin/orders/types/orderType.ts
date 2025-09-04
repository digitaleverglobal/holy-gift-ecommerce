// src/features/orders/types/order.types.ts
import { Types } from "mongoose";

export type ObjectId = Types.ObjectId | string;

export const ORDER_SOURCES = [
  "landing_page",
  "mobile_call",
  "messenger",
  "whatsapp",
  "facebook_group",
  "bulk_sms",
  "failed_orders",
  "wordpress_website",
  "titok",
  "google",
  "website",
  "phone",
  "in_store",
] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "in_courier",
  "delivered",
  "cancelled",
  "returned",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ["cod", "bkash", "sslcommerz", "nagad"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = [
  "unpaid",
  "partial",
  "paid",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DISCOUNT_TYPES = ["percentage", "amount", "none"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const COURIERS = [
  "steadfast",
  "redx",
  "pathao",
  "paperfly",
  "others",
] as const;
export type Courier = (typeof COURIERS)[number];

export interface IOrderItem {
  _id?: ObjectId;
  order_id: ObjectId;
  product_variant_id: ObjectId;
  quantity: number; // >= 1
  unit_price: number; // integer minor units (e.g., paisa)
  subtotal: number; // quantity * unit_price
  discount_type?: DiscountType;
  discount_amount?: number; // integer minor units
  grand_total: number; // subtotal - discount
}

export interface IOrder {
  _id?: ObjectId;

  // customer
  phone?: string;
  name?: string;
  email?: string;
  address?: string;
  district?: string;
  user_ip?: string;

  // classification
  order_source?: OrderSource;
  order_tag?: string | null;
  customer_tag?: string | null;

  // status & payment
  order_status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status?: PaymentStatus;

  // notes & refs
  attachment?: string | null;
  order_note?: string | null;
  staff_note?: string | null;
  packaging_note?: string | null;
  customer_note?: string | null;
  reference_no?: string | null;
  invoice_id?: string | null;

  // assignment & courier
  courier_submitted_at?: Date | null;
  assigned_to?: ObjectId | null;
  assign_by?: ObjectId | null;
  assigned_at?: Date | null;

  courier?: Courier | "others" | null;
  courier_inv_id?: string | null;
  courier_status?: string | null;

  // money (all integers, minor units)
  shipping_charge?: number; // e.g., 10000 = 100.00 BDT
  subtotal: number;
  discount_type?: DiscountType;
  discount_amount?: number;
  grand_total: number;

  advance_payment?: number;
  due_amount?: number;
  courier_charge_to_me?: number;

  // coupon & audit
  coupon_id?: ObjectId | null;
  coupon_amount?: number;
  created_by?: ObjectId | null;

  // derived/relations
  items?: IOrderItem[];

  createdAt?: Date;
  updatedAt?: Date;
}
