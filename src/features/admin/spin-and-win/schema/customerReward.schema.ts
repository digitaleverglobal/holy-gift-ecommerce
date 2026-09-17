import mongoose, { Schema } from "mongoose";
import {
  CUSTOMER_REWARD_STATUSES,
  ICustomerReward,
  SPIN_REWARD_TYPES,
} from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// CUSTOMER REWARD — a reward actually issued to a customer
// ═══════════════════════════════════════════════════════════════
// The redeemable asset. Separate from SpinReward (the definition) so
// that inventory, expiry, status and order linkage are per-customer.

const rewardSnapshotSchema = new Schema(
  {
    label: { type: String, required: true },
    reward_type: { type: String, enum: SPIN_REWARD_TYPES, required: true },
    discount_percentage: { type: Number, default: 0 },
    max_discount_amount: { type: Number, default: 0 },
    discount_amount: { type: Number, default: 0 },
    min_order_value: { type: Number, default: 0 },
    product_id: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    product_title: { type: String },
    free_product_quantity: { type: Number, default: 1 },
  },
  { _id: false },
);

const customerRewardSchema = new Schema<ICustomerReward>(
  {
    reward_code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    campaign_id: {
      type: Schema.Types.ObjectId,
      ref: "SpinCampaign",
      required: true,
      index: true,
    },
    campaign_name: { type: String, required: true },
    spin_id: { type: Schema.Types.ObjectId, ref: "Spin", required: true },
    reward_id: {
      type: Schema.Types.ObjectId,
      ref: "SpinReward",
      required: true,
    },

    customer_id: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },
    phone: { type: String, required: true, trim: true, index: true },
    customer_name: { type: String, required: true, trim: true },

    // Frozen copy of the definition — editing the campaign later must
    // never change what this customer was promised.
    snapshot: { type: rewardSnapshotSchema, required: true },
    allow_coupon_stacking: { type: Boolean, default: false },

    status: {
      type: String,
      enum: CUSTOMER_REWARD_STATUSES,
      default: "available",
      index: true,
    },
    expires_at: { type: Date, default: null, index: true },
    used_at: { type: Date, default: null },
    cancelled_at: { type: Date, default: null },
    cancel_reason: { type: String },

    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true,
    },
    order_invoice_id: { type: String },
    applied_discount_amount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform(_doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Primary redemption lookup: "available rewards for this phone".
customerRewardSchema.index({ phone: 1, status: 1, expires_at: 1 });
customerRewardSchema.index({ campaign_id: 1, status: 1, created_at: -1 });
customerRewardSchema.index({ created_at: -1 });

/**
 * Generates the next reward code (SPN-XXXXXX). Uniqueness is ultimately
 * guaranteed by the unique index; the caller retries on duplicate-key.
 */
customerRewardSchema.statics.generateRewardCode = function () {
  const random = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `SPN-${random}`;
};

/** True when the reward can still be redeemed right now. */
customerRewardSchema.methods.isRedeemable = function (at: Date = new Date()) {
  if (this.status !== "available") return false;
  if (this.expires_at && this.expires_at < at) return false;
  return true;
};

export const CustomerRewardModel =
  mongoose.models.CustomerReward ||
  mongoose.model<ICustomerReward>("CustomerReward", customerRewardSchema);
