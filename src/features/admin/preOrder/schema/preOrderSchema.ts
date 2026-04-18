// preOrder.model.ts
import mongoose, { Schema, Document, Model } from "mongoose";
import {
  COURIERS,
  DISCOUNT_TYPES,
  PAYMENT_STATUSES,
} from "../../orders/types/orderType";
import { ICustomerDoc } from "../../customer/types/customerType";

// PreOrder interface - standalone collection with all order fields + pre-order specific fields
export interface IPreOrderDoc extends Document {
  _id: mongoose.Types.ObjectId;
  customer: mongoose.Types.ObjectId | ICustomerDoc; // relation to Customer

  // Core order fields
  shipping_address: string;
  district?: string;
  thana?: string;
  user_ip?: string;
  order_type: "online" | "pos" | "pre_order" | "dashboard";
  pos_id?: mongoose.Types.ObjectId;
  pre_order_id?: mongoose.Types.ObjectId;

  // Classification
  order_source?: mongoose.Types.ObjectId;
  order_tag?: mongoose.Types.ObjectId;
  customer_tag?: mongoose.Types.ObjectId;

  // Status & payment
  is_duplicate: boolean;
  order_status:
    | "pending"
    | "processing"
    | "delivered"
    | "completed"
    | "in_courier"
    | "cancelled"
    | "returned"
    | "partially_returned"
    | "confirmed"
    | "hold"
    | "pending_return"
    | "damaged"
    | "hand_delivery"
    | "hand_delivery_completed"
    | "other";
  payment_method: mongoose.Types.ObjectId;
  payment_status: "paid" | "unpaid" | "partial";

  // Notes
  attachment?: string;
  order_note?: string;
  staff_note?: string;
  packaging_note?: string;
  customer_note?: string;
  reference_no?: string;
  invoice_id?: string;

  // Assignment
  courier_submitted_at?: Date;
  assigned_to?: mongoose.Types.ObjectId;
  assign_by?: mongoose.Types.ObjectId;
  assigned_at?: Date;

  // Courier
  selected_delivery_option?: mongoose.Types.ObjectId;
  courier: string;
  courier_inv_id?: string;
  courier_status?: string;

  // Money
  transaction_id?: string;
  shipping_charge: number;
  subtotal: number;
  discount_type: "none" | "percentage" | "fixed";
  discount_amount: number;
  grand_total: number;
  advance_payment: number;
  due_amount: number;
  paid_amount: number;
  courier_charge_to_me: number;
  coupon_id?: mongoose.Types.ObjectId;
  coupon_amount: number;
  created_by?: mongoose.Types.ObjectId;

  // Steadfast delivery fields
  steadfast_consignment_id?: number;
  steadfast_tracking_code?: string;
  steadfast_status?: string;
  steadfast_sent_at?: Date;

  // Delivery completion tracking
  delivered_at?: Date;
  completed_at?: Date;
  cancelled_at?: Date;

  // Return tracking fields
  return_amount: number;
  return_note?: string;
  return_processed_by?: mongoose.Types.ObjectId;
  return_processed_at?: Date;

  // PreOrder-specific fields
  followup_date?: Date;
  followup_notes?: string;
  followup_status: "pending" | "contacted" | "closed" | "lost";
  is_star_lead: boolean;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

// PreOrder Item interface
export interface IPreOrderItemDoc extends Document {
  _id: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId;
  product_variant_id: mongoose.Types.ObjectId;
  quantity: number;
  unit_price: number;
  subtotal: number;
  discount_type: "none" | "percentage" | "fixed";
  discount_amount: number;
  grand_total: number;
  return_quantity: number;
  return_reason?: string;
  return_date?: Date;
  return_status: "none" | "requested" | "approved" | "rejected" | "completed";
  createdAt: Date;
  updatedAt: Date;
}

// PreOrder Item Schema
const PreOrderItemSchema = new Schema<IPreOrderItemDoc>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "PreOrder",
      required: true,
      index: true,
    },
    product_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: true,
    },
    quantity: { type: Number, required: true, min: 1 },
    unit_price: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discount_type: { type: String, enum: DISCOUNT_TYPES, default: "none" },
    discount_amount: { type: Number, default: 0, min: 0 },
    grand_total: { type: Number, required: true, min: 0 },

    // Return tracking
    return_quantity: { type: Number, default: 0, min: 0 },
    return_reason: { type: String },
    return_date: { type: Date },
    return_status: {
      type: String,
      enum: ["none", "requested", "approved", "rejected", "completed"],
      default: "none",
    },
  },
  { timestamps: true }
);

// PreOrder Schema - standalone collection
const PreOrderSchema = new Schema<IPreOrderDoc>(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    shipping_address: { type: String, required: true },
    district: { type: String },
    thana: { type: String },
    user_ip: { type: String },
    order_type: {
      type: String,
      enum: ["online", "pos", "pre_order", "dashboard"],
      default: "pre_order",
    },
    pos_id: { type: Schema.Types.ObjectId, ref: "POSSession" },
    pre_order_id: { type: Schema.Types.ObjectId, ref: "PreOrder" },

    // Classification
    order_source: { type: Schema.Types.ObjectId, ref: "OrderSource" },
    order_tag: { type: Schema.Types.ObjectId, ref: "OrderTag" },
    customer_tag: { type: Schema.Types.ObjectId, ref: "CustomerTag" },

    // Status & payment
    is_duplicate: { type: Boolean, default: false },
    order_status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "delivered",
        "completed",
        "in_courier",
        "cancelled",
        "returned",
        "partially_returned",
        "confirmed",
        "hold",
        "pending_return",
        "damaged",
        "hand_delivery",
        "hand_delivery_completed",
        "other",
      ],
      default: "pending",
      index: true,
    },
    payment_method: {
      type: Schema.Types.ObjectId,
      ref: "PaymentMethod",
      required: true,
    },
    payment_status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "unpaid",
      index: true,
    },

    // Notes
    attachment: { type: String },
    order_note: { type: String },
    staff_note: { type: String },
    packaging_note: { type: String },
    customer_note: { type: String },
    reference_no: { type: String, index: true },
    invoice_id: { type: String, index: true },

    // Assignment
    courier_submitted_at: { type: Date },
    assigned_to: { type: Schema.Types.ObjectId, ref: "User" },
    assign_by: { type: Schema.Types.ObjectId, ref: "User" },
    assigned_at: { type: Date },

    // Courier
    selected_delivery_option: {
      type: Schema.Types.ObjectId,
      ref: "DeliveryOption",
      default: null,
    },
    courier: { type: String, enum: [...COURIERS, "others"], default: "others" },
    courier_inv_id: { type: String },
    courier_status: { type: String },

    // Money
    transaction_id: { type: String, index: true },
    shipping_charge: { type: Number, default: 0, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discount_type: { type: String, enum: DISCOUNT_TYPES, default: "none" },
    discount_amount: { type: Number, default: 0, min: 0 },
    grand_total: { type: Number, required: true, min: 0 },
    advance_payment: { type: Number, default: 0, min: 0 },
    due_amount: { type: Number, default: 0, min: 0 },
    paid_amount: { type: Number, default: 0, min: 0 },
    courier_charge_to_me: { type: Number, default: 0, min: 0 },
    coupon_id: { type: Schema.Types.ObjectId, ref: "Coupon" },
    coupon_amount: { type: Number, default: 0, min: 0 },
    created_by: { type: Schema.Types.ObjectId, ref: "Admins" },

    // Steadfast delivery fields
    steadfast_consignment_id: { type: Number },
    steadfast_tracking_code: { type: String },
    steadfast_status: { type: String },
    steadfast_sent_at: { type: Date },

    // Delivery completion tracking
    delivered_at: { type: Date },
    completed_at: { type: Date },
    cancelled_at: { type: Date },

    // Return tracking fields
    return_amount: { type: Number, default: 0, min: 0 },
    return_note: { type: String },
    return_processed_by: { type: Schema.Types.ObjectId, ref: "User" },
    return_processed_at: { type: Date },

    // PreOrder-specific fields
    followup_date: { type: Date },
    followup_notes: { type: String },
    followup_status: {
      type: String,
      enum: ["pending", "contacted", "closed", "lost"],
      default: "pending",
    },
    is_star_lead: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual items for PreOrder
PreOrderSchema.virtual("items", {
  ref: "PreOrderItem",
  localField: "_id",
  foreignField: "order_id",
});

// Indexes
PreOrderSchema.index({ createdAt: -1 });
PreOrderSchema.index({ "customer.phone": 1, createdAt: -1 });
PreOrderSchema.index({ followup_status: 1 });
PreOrderSchema.index({ is_star_lead: 1 });

// Models
export const PreOrderModel: Model<IPreOrderDoc> =
  mongoose.models.PreOrder ||
  mongoose.model<IPreOrderDoc>("PreOrder", PreOrderSchema);

export const PreOrderItemModel: Model<IPreOrderItemDoc> =
  mongoose.models.PreOrderItem ||
  mongoose.model<IPreOrderItemDoc>("PreOrderItem", PreOrderItemSchema);
