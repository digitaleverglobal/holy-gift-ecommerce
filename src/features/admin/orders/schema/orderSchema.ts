// src/features/orders/models/order.model.ts
import mongoose, { Schema, Model, Document } from "mongoose";
import {
  COURIERS,
  DISCOUNT_TYPES,
  IOrder,
  IOrderItem,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "../types/orderType";

export interface IOrderDoc extends Omit<IOrder, "items">, Document {
  _id: mongoose.Types.ObjectId;
}
export interface IOrderItemDoc extends Omit<IOrderItem, "_id">, Document {
  _id: mongoose.Types.ObjectId;
}

const OrderItemSchema = new Schema<IOrderItemDoc>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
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
  },
  { timestamps: true }
);

OrderItemSchema.pre("validate", function (next) {
  if (this.subtotal === undefined) {
    this.subtotal = this.quantity * this.unit_price;
  }
  if (this.discount_type === "none" || !this.discount_type) {
    this.discount_amount = 0;
    this.discount_type = "none";
  }
  if (this.grand_total === undefined) {
    this.grand_total = Math.max(0, this.subtotal - (this.discount_amount || 0));
  }
  next();
});

const OrderSchema = new Schema<IOrderDoc>(
  {
    // customer
    phone: { type: String, index: true },
    name: { type: String },
    email: { type: String, lowercase: true, trim: true },
    address: { type: String },
    district: { type: String },
    user_ip: { type: String },

    // classification
    order_source: {
      type: String,
      enum: ORDER_SOURCES,
      default: "website",
      index: true,
    },
    order_tag: { type: String },
    customer_tag: { type: String },

    // status & payment
    order_status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
      index: true,
      default: "pending",
    },
    payment_method: { type: String, enum: PAYMENT_METHODS, required: true },
    payment_status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "unpaid",
      index: true,
    },

    // notes & refs
    attachment: { type: String },
    order_note: { type: String },
    staff_note: { type: String },
    packaging_note: { type: String },
    customer_note: { type: String },
    reference_no: { type: String, index: true, unique: false },
    invoice_id: { type: String, index: true },

    // assignment & courier
    courier_submitted_at: { type: Date },
    assigned_to: { type: Schema.Types.ObjectId, ref: "User" },
    assign_by: { type: Schema.Types.ObjectId, ref: "User" },
    assigned_at: { type: Date },

    courier: { type: String, enum: [...COURIERS, "others"], default: "others" },
    courier_inv_id: { type: String },
    courier_status: { type: String },

    // money (integers, minor units)
    shipping_charge: { type: Number, default: 0, min: 0 },

    subtotal: { type: Number, required: true, min: 0 },
    discount_type: { type: String, enum: DISCOUNT_TYPES, default: "none" },
    discount_amount: { type: Number, default: 0, min: 0 },
    grand_total: { type: Number, required: true, min: 0 },

    advance_payment: { type: Number, default: 0, min: 0 },
    due_amount: { type: Number, default: 0, min: 0 },
    courier_charge_to_me: { type: Number, default: 0, min: 0 },

    coupon_id: { type: Schema.Types.ObjectId, ref: "Coupon" },
    coupon_amount: { type: Number, default: 0, min: 0 },
    created_by: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Derived money fields sanity
OrderSchema.pre("validate", function (next) {
  if (this.discount_type === "none" || !this.discount_type) {
    this.discount_amount = 0;
    this.discount_type = "none";
  }
  if (this.grand_total === undefined || this.grand_total < 0) {
    this.grand_total = Math.max(
      0,
      (this.subtotal || 0) -
        (this.discount_amount || 0) +
        (this.shipping_charge || 0)
    );
  }
  // due = grand - advance (never negative)
  this.due_amount = Math.max(
    0,
    (this.grand_total || 0) - (this.advance_payment || 0)
  );
  next();
});

// Virtual populate: order.items
OrderSchema.virtual("items", {
  ref: "OrderItem",
  localField: "_id",
  foreignField: "order_id",
});

// Helpful indexes
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ phone: 1, createdAt: -1 });

export const OrderModel: Model<IOrderDoc> =
  mongoose.models.Order || mongoose.model<IOrderDoc>("Order", OrderSchema);

export const OrderItemModel: Model<IOrderItemDoc> =
  mongoose.models.OrderItem ||
  mongoose.model<IOrderItemDoc>("OrderItem", OrderItemSchema);
