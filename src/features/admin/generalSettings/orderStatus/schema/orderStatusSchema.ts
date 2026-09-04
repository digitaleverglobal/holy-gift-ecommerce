import mongoose, { Schema, Document, Model } from "mongoose";
import { IOrderStatus } from "../types/orderStatusTypes";
import { ACTS_AS_CATEGORIES } from "@/features/admin/orders/constants/order-constants";

export interface IOrderStatusDoc
  extends Omit<IOrderStatus, "_id">,
    Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
}

const OrderStatusSchema = new Schema<IOrderStatusDoc>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      maxlength: 50,
      trim: true,
    }, // display label
    slug: {
      type: String,
      required: true,
      unique: true,
      maxlength: 50,
      lowercase: true,
      trim: true,
    }, // stored on orders — immutable after create
    color: { type: String, default: "#6B7280" }, // hex — bg/text derived
    icon: { type: String, default: "" }, // optional emoji
    acts_as: {
      type: String,
      enum: [...ACTS_AS_CATEGORIES],
      required: true,
    },
    available_from: { type: [String], default: [] }, // inbound transition edges
    transitions_to: { type: [String], default: [] }, // outbound transition edges
    sort_order: { type: Number, default: 100 },
    is_active: { type: Boolean, default: true },
    is_system: { type: Boolean, default: false }, // always false on customs
    usage_count: { type: Number, default: 0, min: 0 }, // powers delete guard
  },
  { timestamps: true }
);

OrderStatusSchema.index({ is_active: 1, sort_order: 1 });

export const OrderStatusModel: Model<IOrderStatusDoc> =
  mongoose.models.OrderStatus ||
  mongoose.model<IOrderStatusDoc>("OrderStatus", OrderStatusSchema);
