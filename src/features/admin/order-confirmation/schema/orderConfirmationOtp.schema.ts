import mongoose, { Schema } from "mongoose";

const schema = new Schema(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    customer_id: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    otp_hash: { type: String, required: true, select: false },
    expires_at: { type: Date, required: true, index: true },
    attempts: { type: Number, default: 0 },
    max_attempts: { type: Number, required: true },
    sent_at: { type: Date, required: true },
    consumed_at: Date,
    invalidated_at: Date,
    request_ip_hash: String,
  },
  { timestamps: true },
);

schema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });
schema.index({ order_id: 1, createdAt: -1 });

export const OrderConfirmationOtpModel =
  mongoose.models.OrderConfirmationOtp ||
  mongoose.model("OrderConfirmationOtp", schema);
