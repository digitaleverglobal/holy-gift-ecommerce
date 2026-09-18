import mongoose, { Schema } from "mongoose";
import {
  ISpinCampaign,
  SPIN_AUDIENCES,
  SPIN_CAMPAIGN_STATUSES,
  SPIN_DISPLAY_FREQUENCIES,
  SPIN_PAGE_TARGETS,
} from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN CAMPAIGN — all Spin & Win configuration lives here
// ═══════════════════════════════════════════════════════════════
// Nothing about the feature is hardcoded; the customer-facing modal
// is driven entirely by the active campaign document.

const spinCampaignSchema = new Schema<ISpinCampaign>(
  {
    name: {
      type: String,
      required: [true, "Campaign name is required"],
      trim: true,
      maxlength: [120, "Campaign name cannot exceed 120 characters"],
    },
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: SPIN_CAMPAIGN_STATUSES,
      default: "inactive",
      index: true,
    },
    start_at: { type: Date, default: null },
    end_at: { type: Date, default: null },

    // ── Customer-facing copy ────────────────────────────────────
    display_badge: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "🎁 Special Offer",
    },
    display_title: {
      type: String,
      required: [true, "Display title is required"],
      trim: true,
      maxlength: 120,
      default: "🎁 Spin & Win",
    },
    display_subtitle: {
      type: String,
      trim: true,
      maxlength: 300,
      default:
        "Enter your name and mobile number to spin the wheel and win a reward!",
    },
    terms: { type: String, trim: true, maxlength: 2000 },

    // ── Display behaviour ───────────────────────────────────────
    auto_open: { type: Boolean, default: true },
    open_delay_seconds: { type: Number, default: 5, min: 0, max: 600 },
    page_target: {
      type: String,
      enum: SPIN_PAGE_TARGETS,
      default: "homepage",
    },
    // Only consulted on the product targets. Empty = every product page
    // of the selected shape.
    target_product_slugs: { type: [String], default: [] },
    display_frequency: {
      type: String,
      enum: SPIN_DISPLAY_FREQUENCIES,
      default: "once_per_session",
    },
    display_period_hours: { type: Number, default: 24, min: 0 },
    reopen_after_close: { type: Boolean, default: false },
    show_on_mobile: { type: Boolean, default: true },
    show_on_desktop: { type: Boolean, default: true },

    // ── Eligibility ─────────────────────────────────────────────
    audience: { type: String, enum: SPIN_AUDIENCES, default: "everyone" },
    min_previous_orders: { type: Number, default: 0, min: 0 },
    min_total_purchase: { type: Number, default: 0, min: 0 },

    // ── Anti-abuse (enforced server-side only) ──────────────────
    allow_guest_spin: { type: Boolean, default: true },
    max_spins_per_phone: { type: Number, default: 1, min: 0 },
    max_spins_per_customer: { type: Number, default: 0, min: 0 },
    max_spins_per_day: { type: Number, default: 0, min: 0 },
    cooldown_hours: { type: Number, default: 0, min: 0 },

    // ── Checkout behaviour ──────────────────────────────────────
    auto_apply: { type: Boolean, default: true },
    allow_coupon_stacking: { type: Boolean, default: false },
    reward_validity_hours: { type: Number, default: 720, min: 1 }, // 30 days

    created_by: { type: Schema.Types.ObjectId, ref: "Admins" },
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

// Only one campaign should realistically be live at a time; this index
// keeps the "currently running campaign" lookup cheap.
spinCampaignSchema.index({ status: 1, start_at: 1, end_at: 1 });

/**
 * True when the campaign is active *and* inside its scheduled window.
 * Null start/end means "no bound on that side".
 */
spinCampaignSchema.methods.isRunning = function (at: Date = new Date()) {
  if (this.status !== "active") return false;
  if (this.start_at && at < this.start_at) return false;
  if (this.end_at && at > this.end_at) return false;
  return true;
};

export const SpinCampaignModel =
  mongoose.models.SpinCampaign ||
  mongoose.model<ISpinCampaign>("SpinCampaign", spinCampaignSchema);
