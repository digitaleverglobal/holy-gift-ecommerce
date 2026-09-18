import mongoose from "mongoose";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { CustomerRewardModel } from "../schema/customerReward.schema";
import {
  ICustomerReward,
  IRewardSnapshot,
  RewardEvaluation,
} from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// REWARD CALCULATION — the single source of truth for value
// ═══════════════════════════════════════════════════════════════
// Prices are always re-read from the database; nothing monetary that
// arrives from the browser is ever used. The checkout preview endpoint
// and order creation both call `evaluateRewardForCart`, so what the
// customer is shown and what they are charged cannot drift apart.

export interface CartLine {
  product_variant_id: string;
  quantity: number;
}

export interface ResolvedLine {
  product_variant_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

/**
 * Resolves cart lines to authoritative DB prices.
 * Mirrors the price rule in `calculateFreeDeliveryQuote` (variant special
 * price, then variant regular price) so both engines agree.
 */
export async function resolveCartLines(
  items: CartLine[],
): Promise<{ lines: ResolvedLine[]; subtotal: number }> {
  const variantIds = items
    .map((i) => i.product_variant_id)
    .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

  if (variantIds.length === 0) return { lines: [], subtotal: 0 };

  const variants = await ProductVariantModel.find({
    _id: { $in: variantIds },
  }).lean();
  const variantMap = new Map(variants.map((v: any) => [String(v._id), v]));

  const productIds = [...new Set(variants.map((v: any) => String(v.product_id)))];
  const products = await ProductModel.find({ _id: { $in: productIds } })
    .select("regular_price special_price status title")
    .lean();
  const productMap = new Map(products.map((p: any) => [String(p._id), p]));

  const lines: ResolvedLine[] = [];
  let subtotal = 0;

  for (const item of items) {
    const variant: any = variantMap.get(item.product_variant_id);
    if (!variant) continue;

    const product: any = productMap.get(String(variant.product_id));
    if (!product || product.status !== "active") continue;

    const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
    if (quantity === 0) continue;

    const unitPrice = Number(
      variant.special_price || variant.regular_price || 0,
    );
    const lineTotal = unitPrice * quantity;

    lines.push({
      product_variant_id: String(variant._id),
      product_id: String(variant.product_id),
      quantity,
      unit_price: unitPrice,
      line_total: lineTotal,
    });
    subtotal += lineTotal;
  }

  return { lines, subtotal };
}

/** Extra detail the order route needs to mark the free line item. */
export interface RewardEvaluationInternal extends RewardEvaluation {
  /** Variant that receives the free-product discount. */
  applies_to_variant_id?: string;
  /** How many units of that variant are free. */
  free_quantity?: number;
}

/** The money part of an evaluation, with no reward metadata attached. */
export interface RewardOutcome {
  is_applicable: boolean;
  discount_amount: number;
  free_delivery: boolean;
  amount_needed: number;
  applies_to_variant_id?: string;
  free_quantity?: number;
  message: string;
}

/**
 * Pure discount maths for one reward against one resolved cart.
 *
 * Deliberately free of I/O so the rules that decide real money can be
 * tested exhaustively. `evaluateRewardForCart` supplies the DB-resolved
 * lines; this function never trusts anything else.
 *
 * Invariants:
 *   - a discount can never exceed the cart subtotal
 *   - a percentage discount respects `max_discount_amount` when set
 *   - a free product frees at most `free_product_quantity` units
 */
export function computeRewardOutcome(
  snap: IRewardSnapshot,
  lines: ResolvedLine[],
  subtotal: number,
): RewardOutcome {
  const idle: RewardOutcome = {
    is_applicable: false,
    discount_amount: 0,
    free_delivery: false,
    amount_needed: 0,
    message: "",
  };

  // Minimum-order gate, shared by every value-bearing reward type.
  const minOrder = snap.min_order_value || 0;
  if (minOrder > 0 && subtotal < minOrder) {
    const needed = Math.max(0, minOrder - subtotal);
    return {
      ...idle,
      amount_needed: needed,
      message: `Add ৳${needed.toLocaleString()} more to use your ${snap.label} Spin & Win reward.`,
    };
  }

  switch (snap.reward_type) {
    case "percentage": {
      let discount = Math.round(
        (subtotal * (snap.discount_percentage || 0)) / 100,
      );
      if (snap.max_discount_amount > 0) {
        discount = Math.min(discount, snap.max_discount_amount);
      }
      discount = Math.min(discount, subtotal);
      return {
        ...idle,
        is_applicable: discount > 0,
        discount_amount: discount,
        message: `${snap.label} applied — you saved ৳${discount.toLocaleString()}.`,
      };
    }

    case "fixed": {
      const discount = Math.min(snap.discount_amount || 0, subtotal);
      return {
        ...idle,
        is_applicable: discount > 0,
        discount_amount: discount,
        message: `${snap.label} applied — you saved ৳${discount.toLocaleString()}.`,
      };
    }

    case "free_product": {
      if (!snap.product_id) {
        return { ...idle, message: "This reward is not configured correctly." };
      }

      const targetProductId = String(snap.product_id);
      const matching = lines.find((l) => l.product_id === targetProductId);

      if (!matching) {
        return {
          ...idle,
          message: `Add ${snap.product_title || "the rewarded product"} to your cart to claim your free item.`,
        };
      }

      // Only the eligible quantity is free — extra copies stay payable.
      const freeQty = Math.min(
        snap.free_product_quantity || 1,
        matching.quantity,
      );
      const discount = Math.min(matching.unit_price * freeQty, subtotal);

      return {
        ...idle,
        is_applicable: discount > 0,
        discount_amount: discount,
        applies_to_variant_id: matching.product_variant_id,
        free_quantity: freeQty,
        message: `FREE ${snap.product_title || "product"} applied — ৳${discount.toLocaleString()} off. Delivery charge still applies.`,
      };
    }

    case "free_shipping":
      return {
        ...idle,
        is_applicable: true,
        free_delivery: true,
        message: "Free delivery applied from your Spin & Win reward.",
      };

    case "none":
    default:
      return { ...idle, message: "This reward has no redeemable value." };
  }
}

/**
 * Computes what a reward is worth against a specific cart, right now.
 *
 * Returns `is_applicable: false` with a human-readable `message` when the
 * reward exists but the cart does not yet qualify (e.g. below the minimum
 * order value) — the checkout uses that to nudge the customer.
 */
export async function evaluateRewardForCart(
  reward: ICustomerReward,
  items: CartLine[],
): Promise<RewardEvaluationInternal> {
  const snap = reward.snapshot;
  const { lines, subtotal } = await resolveCartLines(items);

  const base: RewardEvaluationInternal = {
    reward_code: reward.reward_code,
    campaign_name: reward.campaign_name,
    label: snap.label,
    reward_type: snap.reward_type,
    is_applicable: false,
    discount_amount: 0,
    free_delivery: false,
    min_order_value: snap.min_order_value || 0,
    amount_needed: 0,
    expires_at: reward.expires_at
      ? new Date(reward.expires_at).toISOString()
      : undefined,
    product_id: snap.product_id ? String(snap.product_id) : undefined,
    product_title: snap.product_title,
    message: "",
  };

  // A reward must still be redeemable before its value matters.
  if (reward.status !== "available") {
    return { ...base, message: "This reward has already been used." };
  }
  if (reward.expires_at && new Date(reward.expires_at) < new Date()) {
    return { ...base, message: "This reward has expired." };
  }

  return { ...base, ...computeRewardOutcome(snap, lines, subtotal) };
}

/**
 * Finds the reward a phone number can currently redeem.
 *
 * Expired rows are flipped to `expired` as they are encountered, so the
 * admin winner list stays truthful without needing a cron job.
 * When several rewards are available the most recent one wins.
 */
export async function findRedeemableReward(
  phone: string,
  rewardCode?: string,
): Promise<ICustomerReward | null> {
  const query: Record<string, unknown> = { phone, status: "available" };
  if (rewardCode) query.reward_code = rewardCode.toUpperCase();

  const candidates = await CustomerRewardModel.find(query)
    .sort({ created_at: -1 })
    .limit(20)
    .lean<ICustomerReward[]>();

  const now = new Date();
  const expiredIds: mongoose.Types.ObjectId[] = [];
  let redeemable: ICustomerReward | null = null;

  for (const reward of candidates) {
    if (reward.expires_at && new Date(reward.expires_at) < now) {
      expiredIds.push(reward._id);
      continue;
    }
    if (!redeemable) redeemable = reward;
  }

  if (expiredIds.length > 0) {
    // Lazy expiry sweep — safe to fire and forget.
    await CustomerRewardModel.updateMany(
      { _id: { $in: expiredIds }, status: "available" },
      { $set: { status: "expired" } },
    ).catch(() => undefined);
  }

  return redeemable;
}
