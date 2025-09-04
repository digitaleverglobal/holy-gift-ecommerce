import mongoose, { Schema, Document, Model } from "mongoose";
import { ICustomerTag } from "../types/customerTagTypes";

const CustomerTagSchema = new Schema<ICustomerTag>(
  {
    name: { type: String, required: true, unique: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const CustomerTagModel: Model<ICustomerTag> =
  mongoose.models.CustomerTag ||
  mongoose.model<ICustomerTag>("CustomerTag", CustomerTagSchema);
