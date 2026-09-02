import mongoose, { Schema, type Document } from "mongoose";

export interface IDeliverySettings extends Document {
  key: "global";
  cart_total_free_delivery_enabled: boolean;
  cart_total_free_delivery_minimum: number;
}

const deliverySettingsSchema = new Schema<IDeliverySettings>(
  {
    key: { type: String, enum: ["global"], default: "global", unique: true },
    cart_total_free_delivery_enabled: { type: Boolean, default: false },
    cart_total_free_delivery_minimum: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

export const DeliverySettingsModel =
  mongoose.models.DeliverySettings ||
  mongoose.model<IDeliverySettings>("DeliverySettings", deliverySettingsSchema);
