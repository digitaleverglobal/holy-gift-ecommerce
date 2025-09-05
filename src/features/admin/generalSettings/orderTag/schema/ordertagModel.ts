import mongoose, { Schema, Document, Model } from "mongoose";
import { IOrderTag } from "../types/orderTagTypes";

const OrderTagSchema = new Schema<IOrderTag>(
  {
    name: { type: String, required: true, unique: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const OrderTagModel: Model<IOrderTag> =
  mongoose.models.OrderTag ||
  mongoose.model<IOrderTag>("OrderTag", OrderTagSchema);
