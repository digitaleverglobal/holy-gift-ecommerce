import mongoose, { Schema } from "mongoose";
import { ISpinReward, SPIN_REWARD_TYPES } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN REWARD — a wheel segment *definition*
// ═══════════════════════════════════════════════════════════════
// This is the template, not the thing a customer owns. Issuing one to
// a customer produces a CustomerReward that snapshots these values, so
// editing a segment later never rewrites history.

const spinRewardSchema = new Schema<ISpinReward>(
  {
    campaign_id: {
      type: Schema.Types.ObjectId,
      ref: "SpinCampaign",
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: [true, "Reward label is required"],
      trim: true,
      maxlength: [60, "Label cannot exceed 60 characters"],
    },
    reward_type: {
      type: String,
      enum: SPIN_REWARD_TYPES,
      required: [true, "Reward type is required"],
    },

    // percentage
    discount_percentage: { type: Number, default: 0, min: 0, max: 100 },
    max_discount_amount: { type: Number, default: 0, min: 0 },

    // fixed
    discount_amount: { type: Number, default: 0, min: 0 },

    // condition shared by discount types
    min_order_value: { type: Number, default: 0, min: 0 },

    // free_product
    product_id: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    free_product_quantity: { type: Number, default: 1, min: 1 },

    probability_weight: {
      type: Number,
      required: true,
      default: 1,
      min: [0, "Probability weight cannot be negative"],
    },

    // null = unlimited stock
    total_quantity: { type: Number, default: null, min: 0 },
    issued_count: { type: Number, default: 0, min: 0 },

    validity_hours: { type: Number, default: 0, min: 0 },

    segment_color: { type: String, trim: true },
    image_url: { type: String, trim: true, default: "" },
    sort_order: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true },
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

spinRewardSchema.index({ campaign_id: 1, sort_order: 1 });
spinRewardSchema.index({ campaign_id: 1, is_active: 1 });

/** Remaining stock, or null when the reward is unlimited. */
spinRewardSchema.virtual("remaining_quantity").get(function (this: ISpinReward) {
  if (this.total_quantity === null || this.total_quantity === undefined) {
    return null;
  }
  return Math.max(0, this.total_quantity - (this.issued_count || 0));
});

spinRewardSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret: any) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const SpinRewardModel =
  mongoose.models.SpinReward ||
  mongoose.model<ISpinReward>("SpinReward", spinRewardSchema);
