import mongoose, { Model, Schema } from "mongoose";
import { IPaymentGateway } from "../types/gatewayTypes";

const PaymentGatewaySchema = new Schema<IPaymentGateway>(
  {
    title: { type: String, required: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 500 },
    status: { type: String, enum: ["active", "inactive"], required: true },
    type: { type: String, enum: ["sslcommerz", "bkash"], required: true },

    // SSLCommerz
    storeId: { type: String },
    storePassword: { type: String },

    // bKash
    appKey: { type: String },
    appSecret: { type: String },
    username: { type: String },
    password: { type: String },
  },
  { timestamps: true }
);

// Ensure required fields per type
PaymentGatewaySchema.pre("validate", function (next) {
  if (this.type === "sslcommerz") {
    if (!this.storeId || !this.storePassword) {
      return next(new Error("SSLCommerz requires storeId and storePassword"));
    }
  }

  if (this.type === "bkash") {
    if (!this.appKey || !this.appSecret || !this.username || !this.password) {
      return next(
        new Error("bKash requires appKey, appSecret, username, and password")
      );
    }
  }

  next();
});

export const PaymentGatewayModel: Model<IPaymentGateway> =
  mongoose.models.PaymentGateway ||
  mongoose.model<IPaymentGateway>("PaymentGateway", PaymentGatewaySchema);
