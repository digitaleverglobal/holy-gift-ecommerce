import mongoose, { Schema } from "mongoose";
import { ICustomerDoc } from "../types/customerType";

const CustomerSchema: Schema = new Schema<ICustomerDoc>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    alternative_phone: { type: String, trim: true },
    email: {
      type: String,
      sparse: true,
      lowercase: true,
      unique: false,
      trim: true,
    },
    address: { type: String, required: true },
    district: { type: String, required: true },
    joined: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["active", "inactive", "blocked", "blacklisted"],
      default: "active",
    },
    customer_tag: {
      type: Schema.Types.ObjectId,
      ref: "CustomerTag",
      required: false,
    },
    notes: { type: String, trim: true },
    total_order: { type: Number, default: 0 },
    total_completed_order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CustomerModel =
  mongoose.models.Customer ||
  mongoose.model<ICustomerDoc>("Customer", CustomerSchema);
