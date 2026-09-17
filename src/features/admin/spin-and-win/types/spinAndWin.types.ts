import type mongoose from "mongoose";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN — SHARED TYPES
// ═══════════════════════════════════════════════════════════════
// Reward *definitions* (SpinReward) are kept separate from rewards
// *issued to a customer* (CustomerReward) so inventory, expiry and
// audit stay independent of each other.

/**
 * Reward types. New types can be appended without touching the
 * campaign/spin/issue pipeline — only the discount resolver in
 * `lib/rewardCalculation.ts` needs a new branch.
 */
export const SPIN_REWARD_TYPES = [
  "percentage", // % off the cart, optionally capped
  "fixed", // flat amount off the cart
  "free_product", // a specific product becomes ৳0
  "free_shipping", // delivery charge waived
  "none", // "Better Luck Next Time" — a losing segment
] as const;
export type SpinRewardType = (typeof SPIN_REWARD_TYPES)[number];

/** Types that never produce a redeemable CustomerReward. */
export const NON_WINNING_REWARD_TYPES: SpinRewardType[] = ["none"];

export const SPIN_CAMPAIGN_STATUSES = ["active", "inactive"] as const;
export type SpinCampaignStatus = (typeof SPIN_CAMPAIGN_STATUSES)[number];

/**
 * Lifecycle of an issued reward. Lowercase to match the rest of the
 * codebase (order_status, coupon status, support status).
 * `available` → `used` on order creation; `expired`/`cancelled` are terminal.
 */
export const CUSTOMER_REWARD_STATUSES = [
  "available",
  "used",
  "expired",
  "cancelled",
] as const;
export type CustomerRewardStatus = (typeof CUSTOMER_REWARD_STATUSES)[number];

/** Who is allowed to spin. */
export const SPIN_AUDIENCES = [
  "everyone",
  "logged_in",
  "guest",
  "new_customers", // no previous orders
  "existing_customers", // at least one previous order
] as const;
export type SpinAudience = (typeof SPIN_AUDIENCES)[number];

/**
 * Where the modal may auto-open. The two product targets map to this
 * storefront's two product routes — `product_details` to /products/<slug>
 * and `landing_page` to /product/<slug> — each narrowed further by
 * `target_product_slugs` when that list is non-empty.
 */
export const SPIN_PAGE_TARGETS = [
  "homepage",
  "all_pages",
  "product_details",
  "landing_page",
] as const;
export type SpinPageTarget = (typeof SPIN_PAGE_TARGETS)[number];

/** How often the modal auto-opens for the same visitor. */
export const SPIN_DISPLAY_FREQUENCIES = [
  "every_visit",
  "once_per_session",
  "once_per_customer",
  "once_per_period",
] as const;
export type SpinDisplayFrequency = (typeof SPIN_DISPLAY_FREQUENCIES)[number];

// ═══════════════════════════════════════════════════════════════
// CAMPAIGN
// ═══════════════════════════════════════════════════════════════

export interface ISpinCampaign {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  status: SpinCampaignStatus;
  start_at?: Date | null;
  end_at?: Date | null;

  // Customer-facing copy
  /** Small pill shown above the title, e.g. "🎁 বিশেষ অফার". */
  display_badge?: string;
  display_title: string;
  display_subtitle?: string;
  terms?: string;

  // Display behaviour
  auto_open: boolean;
  open_delay_seconds: number;
  page_target: SpinPageTarget;
  /**
   * Product slugs the wheel is limited to on the product targets. Empty
   * means every product page of the selected shape.
   */
  target_product_slugs: string[];
  display_frequency: SpinDisplayFrequency;
  display_period_hours: number;
  reopen_after_close: boolean;
  show_on_mobile: boolean;
  show_on_desktop: boolean;

  // Eligibility
  audience: SpinAudience;
  min_previous_orders: number;
  min_total_purchase: number;

  // Anti-abuse (all enforced server-side)
  allow_guest_spin: boolean;
  max_spins_per_phone: number; // 0 = unlimited
  max_spins_per_customer: number; // 0 = unlimited
  max_spins_per_day: number; // per phone, per day. 0 = unlimited
  cooldown_hours: number; // 0 = no cooldown

  // Checkout behaviour
  auto_apply: boolean;
  allow_coupon_stacking: boolean;
  reward_validity_hours: number; // default expiry for issued rewards

  created_by?: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

// ═══════════════════════════════════════════════════════════════
// REWARD DEFINITION (a wheel segment)
// ═══════════════════════════════════════════════════════════════

export interface ISpinReward {
  _id: mongoose.Types.ObjectId;
  campaign_id: mongoose.Types.ObjectId;
  label: string;
  reward_type: SpinRewardType;

  // percentage
  discount_percentage: number;
  max_discount_amount: number; // 0 = uncapped

  // fixed
  discount_amount: number;

  // shared condition
  min_order_value: number;

  // free_product
  product_id?: mongoose.Types.ObjectId | null;
  free_product_quantity: number;

  /** Relative weight for the weighted draw. Higher = more likely. */
  probability_weight: number;

  /** null = unlimited stock. */
  total_quantity: number | null;
  issued_count: number;

  /** Overrides the campaign default when > 0. */
  validity_hours: number;

  segment_color?: string;
  /**
   * Artwork shown on the wheel's inner rim. Either every active segment
   * in a campaign has one or none do — a half-illustrated wheel looks
   * broken, so activation refuses the mixed state.
   */
  image_url?: string;
  sort_order: number;
  is_active: boolean;

  created_at: Date;
  updated_at: Date;
}

// ═══════════════════════════════════════════════════════════════
// SPIN ATTEMPT (ledger — powers anti-abuse + audit trail)
// ═══════════════════════════════════════════════════════════════

export interface ISpin {
  _id: mongoose.Types.ObjectId;
  campaign_id: mongoose.Types.ObjectId;
  reward_id?: mongoose.Types.ObjectId | null;
  customer_reward_id?: mongoose.Types.ObjectId | null;
  customer_id?: mongoose.Types.ObjectId | null;

  customer_name: string;
  phone: string;

  is_winning: boolean;
  reward_type: SpinRewardType;
  reward_label: string;

  ip_address?: string;
  device_id?: string;
  session_id?: string;
  user_agent?: string;

  created_at: Date;
  updated_at: Date;
}

// ═══════════════════════════════════════════════════════════════
// ISSUED REWARD (the redeemable asset)
// ═══════════════════════════════════════════════════════════════

/**
 * Immutable copy of the reward definition at the moment of issue, so
 * later edits to the campaign can never change what a customer was
 * promised.
 */
export interface IRewardSnapshot {
  label: string;
  reward_type: SpinRewardType;
  discount_percentage: number;
  max_discount_amount: number;
  discount_amount: number;
  min_order_value: number;
  product_id?: mongoose.Types.ObjectId | null;
  product_title?: string;
  free_product_quantity: number;
}

export interface ICustomerReward {
  _id: mongoose.Types.ObjectId;
  reward_code: string; // SPN-XXXXXX
  campaign_id: mongoose.Types.ObjectId;
  campaign_name: string;
  spin_id: mongoose.Types.ObjectId;
  reward_id: mongoose.Types.ObjectId;

  customer_id?: mongoose.Types.ObjectId | null;
  phone: string;
  customer_name: string;

  snapshot: IRewardSnapshot;
  allow_coupon_stacking: boolean;

  status: CustomerRewardStatus;
  expires_at?: Date | null;
  used_at?: Date | null;
  cancelled_at?: Date | null;
  cancel_reason?: string;

  order_id?: mongoose.Types.ObjectId | null;
  order_invoice_id?: string;
  /** Monetary value actually granted on the order that consumed it. */
  applied_discount_amount: number;

  created_at: Date;
  updated_at: Date;
}

// ═══════════════════════════════════════════════════════════════
// RUNTIME / API SHAPES
// ═══════════════════════════════════════════════════════════════

/** A wheel segment as exposed to the browser — no probability or stock leaked. */
export interface PublicSpinSegment {
  id: string;
  label: string;
  reward_type: SpinRewardType;
  segment_color?: string;
  image_url?: string;
}

export interface PublicSpinCampaign {
  id: string;
  display_badge?: string;
  display_title: string;
  display_subtitle?: string;
  terms?: string;
  auto_open: boolean;
  open_delay_seconds: number;
  page_target: SpinPageTarget;
  target_product_slugs: string[];
  display_frequency: SpinDisplayFrequency;
  display_period_hours: number;
  reopen_after_close: boolean;
  show_on_mobile: boolean;
  show_on_desktop: boolean;
  allow_guest_spin: boolean;
  segments: PublicSpinSegment[];
}

/** Result of a spin, returned after the backend has already decided. */
export interface SpinResult {
  spin_id: string;
  /** Index into `segments` the wheel animation must land on. */
  segment_index: number;
  segment_id: string;
  is_winning: boolean;
  reward_label: string;
  reward_type: SpinRewardType;
  reward_code?: string;
  min_order_value?: number;
  expires_at?: string;
  product_title?: string;
  description: string;
}

/** Server-computed preview of a reward against a live cart. */
export interface RewardEvaluation {
  reward_code: string;
  campaign_name: string;
  label: string;
  reward_type: SpinRewardType;
  /** True when the cart currently satisfies every condition. */
  is_applicable: boolean;
  /** Monetary discount, server-computed. 0 for free_shipping. */
  discount_amount: number;
  free_delivery: boolean;
  min_order_value: number;
  /** Set when the cart is below `min_order_value`. */
  amount_needed: number;
  expires_at?: string;
  product_id?: string;
  product_title?: string;
  /** Human-readable reason shown in the checkout summary. */
  message: string;
}
