import mongoose, { Schema, Model } from "mongoose";
import { IPaymentGateway } from "../types/gatewayTypes";

const PaymentGatewaySchema = new Schema<IPaymentGateway>(
  {
    title: { type: String, required: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    status: { type: String, enum: ["active", "inactive"], required: true },
    type: {
      type: String,
      enum: ["cod", "bkash", "sslcommerz"],
      required: true,
    },

    charge_option: {
      type: String,
      enum: [
        "full_payment",
        "delivery_charge_only",
        "percentage",
        "fixed_amount",
      ],
    },

    // COD (no extra fields needed)

    // SSLCommerz
    store_id: { type: String },
    store_password: { type: String },

    // bKash
    app_key: { type: String },
    app_secret: { type: String },
    username: { type: String },
    password: { type: String },

    // optional for percentage/fixed configs
    percentage_value: { type: Number, min: 0, max: 100 },
    fixed_amount: { type: Number, min: 0 },
  },
  { timestamps: true }
);

// Validation rules
PaymentGatewaySchema.pre("validate", async function (next) {
  if (this.type === "cod") {
    // COD needs no credentials
    this.store_id = undefined;
    this.store_password = undefined;
    this.app_key = undefined;
    this.app_secret = undefined;
    this.username = undefined;
    this.password = undefined;
  }

  // if (this.type === "sslcommerz") {
  //   if (!this.store_id || !this.store_password) {
  //     return next(new Error("SSLCommerz requires store_id and store_password"));
  //   }
  // }

  // if (this.type === "bkash") {
  //   if (!this.app_key || !this.app_secret || !this.username || !this.password) {
  //     return next(
  //       new Error("bKash requires app_key, app_secret, username, and password")
  //     );
  //   }
  // }

  // Constraint: each chargeOption can only exist once across all gateways
  if (this.charge_option) {
    const existing = await mongoose.models.PaymentGateway.findOne({
      _id: { $ne: this._id }, // exclude current doc if updating
      charge_option: this.charge_option,
    });

    if (existing) {
      return next(
        new Error(
          `Charge option "${this.charge_option}" is already configured by ${existing.type}. Only one gateway can use a specific charge option at a time.`
        )
      );
    }
  }

  // Constraint: percentage and fixed_amount should have values
  if (
    this.charge_option === "percentage" &&
    (this.percentage_value == null || this.percentage_value <= 0)
  ) {
    return next(
      new Error(
        "percentage_value must be provided for percentage charge option"
      )
    );
  }

  if (
    this.charge_option === "fixed_amount" &&
    (this.fixed_amount == null || this.fixed_amount <= 0)
  ) {
    return next(
      new Error("fixed_amount must be provided for fixed_amount charge option")
    );
  }

  next();
});

export const PaymentGatewayModel: Model<IPaymentGateway> =
  mongoose.models.PaymentGateway ||
  mongoose.model<IPaymentGateway>("PaymentGateway", PaymentGatewaySchema);
