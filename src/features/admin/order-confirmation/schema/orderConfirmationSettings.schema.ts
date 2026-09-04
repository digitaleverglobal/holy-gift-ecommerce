import mongoose, { Schema } from "mongoose";

export interface IOrderConfirmationSettings {
  enabled: boolean;
  otp_expiry_seconds: number;
  resend_cooldown_seconds: number;
  max_verification_attempts: number;
  max_requests_per_hour: number;
  success_page_language: "bn" | "en";
  updated_by?: mongoose.Types.ObjectId;
}

const schema = new Schema<IOrderConfirmationSettings>(
  {
    enabled: { type: Boolean, default: false },
    otp_expiry_seconds: { type: Number, default: 300, min: 60, max: 900 },
    resend_cooldown_seconds: { type: Number, default: 60, min: 30, max: 300 },
    max_verification_attempts: { type: Number, default: 5, min: 3, max: 10 },
    max_requests_per_hour: { type: Number, default: 5, min: 1, max: 20 },
    success_page_language: {
      type: String,
      enum: ["bn", "en"],
      default: "bn",
    },
    updated_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  { timestamps: true },
);

export const OrderConfirmationSettingsModel =
  mongoose.models.OrderConfirmationSettings ||
  mongoose.model<IOrderConfirmationSettings>(
    "OrderConfirmationSettings",
    schema,
  );

export async function getOrderConfirmationSettings() {
  return (
    (await OrderConfirmationSettingsModel.findOne()) ||
    (await OrderConfirmationSettingsModel.create({}))
  );
}
