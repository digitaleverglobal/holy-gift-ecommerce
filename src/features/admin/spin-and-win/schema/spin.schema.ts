import mongoose, { Schema } from "mongoose";
import { ISpin, SPIN_REWARD_TYPES } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN — one row per spin attempt
// ═══════════════════════════════════════════════════════════════
// Doubles as the anti-abuse ledger (limits are counted from here) and
// the audit trail. Losing spins are recorded too, so "who spun, when,
// and what did they get" is always answerable.

const spinSchema = new Schema<ISpin>(
  {
    campaign_id: {
      type: Schema.Types.ObjectId,
      ref: "SpinCampaign",
      required: true,
      index: true,
    },
    reward_id: {
      type: Schema.Types.ObjectId,
      ref: "SpinReward",
      default: null,
    },
    customer_reward_id: {
      type: Schema.Types.ObjectId,
      ref: "CustomerReward",
      default: null,
    },
    customer_id: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },

    customer_name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, index: true },

    is_winning: { type: Boolean, default: false },
    reward_type: { type: String, enum: SPIN_REWARD_TYPES, required: true },
    reward_label: { type: String, required: true, trim: true },

    ip_address: { type: String },
    device_id: { type: String, index: true },
    session_id: { type: String },
    user_agent: { type: String },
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

// Drives the per-phone / per-day / cooldown limit queries.
spinSchema.index({ campaign_id: 1, phone: 1, created_at: -1 });
spinSchema.index({ campaign_id: 1, customer_id: 1, created_at: -1 });
spinSchema.index({ created_at: -1 });

export const SpinModel =
  mongoose.models.Spin || mongoose.model<ISpin>("Spin", spinSchema);
