import mongoose, { Schema, Model } from "mongoose";
import { IOrderSource } from "../types/orderSourceTypes";

const OrderSourceSchema = new Schema<IOrderSource>(
  {
    name: { type: String, required: true, unique: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    is_active: { type: Boolean, default: true },
    is_default: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Always register the model, even if it exists
export const OrderSourceModel: Model<IOrderSource> =
  mongoose.models.OrderSource ||
  mongoose.model<IOrderSource>("OrderSource", OrderSourceSchema);
