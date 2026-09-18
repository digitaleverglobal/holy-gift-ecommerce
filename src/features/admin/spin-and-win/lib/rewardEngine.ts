import mongoose from "mongoose";
import { SpinRewardModel } from "../schema/spinReward.schema";
import { CustomerRewardModel } from "../schema/customerReward.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import {
  ISpinCampaign,
  ISpinReward,
  NON_WINNING_REWARD_TYPES,
} from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// REWARD ENGINE — the backend decides what was won. Always.
// ═══════════════════════════════════════════════════════════════
// The browser never picks a reward; it only animates to the segment
// index the server returns. See `selectReward` for the draw and
// `claimRewardStock` for the concurrency guarantee.

/** A reward is drawable when active and (unlimited OR still in stock). */
function hasStock(reward: ISpinReward): boolean {
  if (reward.total_quantity === null || reward.total_quantity === undefined) {
    return true;
  }
  return (reward.issued_count || 0) < reward.total_quantity;
}

/**
 * Weighted random draw over the supplied rewards.
 * Returns null when no reward has a positive weight.
 */
export function drawWeighted(rewards: ISpinReward[]): ISpinReward | null {
  const pool = rewards.filter((r) => (r.probability_weight || 0) > 0);
  if (pool.length === 0) return null;

  const totalWeight = pool.reduce((sum, r) => sum + r.probability_weight, 0);
  if (totalWeight <= 0) return null;

  let ticket = Math.random() * totalWeight;
  for (const reward of pool) {
    ticket -= reward.probability_weight;
    if (ticket <= 0) return reward;
  }
  // Floating-point guard — fall back to the last entry.
  return pool[pool.length - 1];
}

/**
 * Atomically reserves one unit of a limited reward.
 *
 * The conditional `$expr` in the filter means two simultaneous spins can
 * never both claim the last unit: MongoDB applies the filter and the
 * `$inc` as a single atomic operation on the document, so exactly one of
 * them matches. Unlimited rewards short-circuit and always succeed.
 *
 * @returns true when stock was successfully reserved.
 */
export async function claimRewardStock(
  rewardId: mongoose.Types.ObjectId | string,
): Promise<boolean> {
  const reward = await SpinRewardModel.findById(rewardId).select(
    "total_quantity",
  );
  if (!reward) return false;

  // Unlimited stock — nothing to reserve, but still track issuance.
  if (reward.total_quantity === null || reward.total_quantity === undefined) {
    await SpinRewardModel.updateOne(
      { _id: rewardId },
      { $inc: { issued_count: 1 } },
    );
    return true;
  }

  const claimed = await SpinRewardModel.findOneAndUpdate(
    {
      _id: rewardId,
      is_active: true,
      $expr: { $lt: ["$issued_count", "$total_quantity"] },
    },
    { $inc: { issued_count: 1 } },
    { new: true },
  );

  return Boolean(claimed);
}

/** Releases a previously claimed unit (used when issuing fails downstream). */
export async function releaseRewardStock(
  rewardId: mongoose.Types.ObjectId | string,
): Promise<void> {
  await SpinRewardModel.updateOne(
    { _id: rewardId, issued_count: { $gt: 0 } },
    { $inc: { issued_count: -1 } },
  );
}

/**
 * Picks a reward and reserves its stock.
 *
 * If the drawn reward is sold out by the time we try to claim it (a race
 * with another spin), it is dropped from the pool and the draw repeats.
 * Non-winning segments ("Better Luck Next Time") are returned without
 * consuming stock.
 *
 * @returns the reward to award, or null when every segment is exhausted.
 */
export async function selectReward(
  campaignId: mongoose.Types.ObjectId | string,
): Promise<{ reward: ISpinReward; stockClaimed: boolean } | null> {
  const allRewards = (await SpinRewardModel.find({
    campaign_id: campaignId,
    is_active: true,
  })
    .sort({ sort_order: 1 })
    .lean()) as unknown as ISpinReward[];

  let pool = allRewards.filter(hasStock);

  // Bounded retry: each failed claim removes one candidate.
  for (let attempt = 0; attempt < allRewards.length + 1; attempt++) {
    const drawn = drawWeighted(pool);
    if (!drawn) return null;

    // Losing segments are unlimited by definition — no stock to take.
    if (NON_WINNING_REWARD_TYPES.includes(drawn.reward_type)) {
      return { reward: drawn, stockClaimed: false };
    }

    const claimed = await claimRewardStock(drawn._id);
    if (claimed) {
      return { reward: drawn, stockClaimed: true };
    }

    // Lost the race — drop it and redraw.
    pool = pool.filter((r) => String(r._id) !== String(drawn._id));
  }

  return null;
}

/**
 * Creates the CustomerReward record for a winning spin.
 *
 * Snapshots the definition so later campaign edits cannot retroactively
 * change what the customer was promised. Retries on reward-code collision
 * (the unique index is the real guarantee).
 */
export async function issueCustomerReward(params: {
  campaign: ISpinCampaign;
  reward: ISpinReward;
  spinId: mongoose.Types.ObjectId;
  customerId?: mongoose.Types.ObjectId | null;
  phone: string;
  customerName: string;
}) {
  const { campaign, reward, spinId, customerId, phone, customerName } = params;

  // Resolve the product title now so the admin/checkout never has to join.
  let productTitle: string | undefined;
  if (reward.reward_type === "free_product" && reward.product_id) {
    const product = await ProductModel.findById(reward.product_id)
      .select("title")
      .lean<{ title?: string } | null>();
    productTitle = product?.title;
  }

  const validityHours =
    reward.validity_hours > 0
      ? reward.validity_hours
      : campaign.reward_validity_hours;
  const expiresAt =
    validityHours > 0
      ? new Date(Date.now() + validityHours * 60 * 60 * 1000)
      : null;

  const snapshot = {
    label: reward.label,
    reward_type: reward.reward_type,
    discount_percentage: reward.discount_percentage || 0,
    max_discount_amount: reward.max_discount_amount || 0,
    discount_amount: reward.discount_amount || 0,
    min_order_value: reward.min_order_value || 0,
    product_id: reward.product_id || null,
    product_title: productTitle,
    free_product_quantity: reward.free_product_quantity || 1,
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await CustomerRewardModel.create({
        reward_code: (CustomerRewardModel as any).generateRewardCode(),
        campaign_id: campaign._id,
        campaign_name: campaign.name,
        spin_id: spinId,
        reward_id: reward._id,
        customer_id: customerId || null,
        phone,
        customer_name: customerName,
        snapshot,
        allow_coupon_stacking: campaign.allow_coupon_stacking,
        status: "available",
        expires_at: expiresAt,
      });
    } catch (error: any) {
      // 11000 = duplicate reward_code; regenerate and retry.
      if (error?.code === 11000 && attempt < 4) continue;
      throw error;
    }
  }

  throw new Error("Could not generate a unique reward code");
}
