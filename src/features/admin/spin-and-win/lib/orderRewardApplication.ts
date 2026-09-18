import mongoose from "mongoose";
import { CustomerRewardModel } from "../schema/customerReward.schema";
import {
  CartLine,
  RewardEvaluationInternal,
  evaluateRewardForCart,
  findRedeemableReward,
} from "./rewardCalculation";
import { ICustomerReward } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// ORDER-TIME REWARD APPLICATION
// ═══════════════════════════════════════════════════════════════
// Used by POST /api/order. The flow is reserve → build order → commit,
// with a compensating release if anything in between fails:
//
//   1. resolveSpinRewardForOrder  — re-validate and re-price from the DB
//   2. consumeSpinReward          — atomic available→used flip
//   3. finalizeSpinReward         — attach the order once it exists
//   4. releaseSpinReward          — compensation if step 3 never happens
//
// Consuming before the order exists is deliberate: two orders racing on
// the same reward must not both succeed, and an orphaned "used" reward
// is recoverable by an admin whereas a double-spend is not.

export interface ResolvedSpinReward {
  reward: ICustomerReward;
  evaluation: RewardEvaluationInternal;
}

/**
 * Finds and prices the reward for an order being placed.
 *
 * Returns null when there is no reward, or when the cart does not
 * satisfy the reward's conditions — the order then proceeds without it
 * rather than failing, which matches how coupons behave here.
 */
export async function resolveSpinRewardForOrder(params: {
  phone: string;
  rewardCode?: string;
  items: CartLine[];
}): Promise<ResolvedSpinReward | null> {
  const { phone, rewardCode, items } = params;

  const reward = await findRedeemableReward(phone, rewardCode);
  if (!reward) return null;

  const evaluation = await evaluateRewardForCart(reward, items);
  if (!evaluation.is_applicable) return null;

  return { reward, evaluation };
}

/**
 * Atomically marks a reward as used.
 *
 * The `status: "available"` clause in the filter is the single-use
 * guarantee: concurrent requests both matching is impossible, so exactly
 * one caller gets `true`.
 */
export async function consumeSpinReward(
  rewardId: mongoose.Types.ObjectId | string,
): Promise<boolean> {
  const consumed = await CustomerRewardModel.findOneAndUpdate(
    { _id: rewardId, status: "available" },
    { $set: { status: "used", used_at: new Date() } },
    { new: true },
  );
  return Boolean(consumed);
}

/** Attaches the order that consumed the reward. */
export async function finalizeSpinReward(params: {
  rewardId: mongoose.Types.ObjectId | string;
  orderId: mongoose.Types.ObjectId | string;
  orderInvoiceId?: string;
  discountAmount: number;
}): Promise<void> {
  await CustomerRewardModel.updateOne(
    { _id: params.rewardId },
    {
      $set: {
        order_id: params.orderId,
        order_invoice_id: params.orderInvoiceId,
        applied_discount_amount: params.discountAmount,
      },
    },
  );
}

/** Compensation: returns a reserved reward to the customer. */
export async function releaseSpinReward(
  rewardId: mongoose.Types.ObjectId | string,
): Promise<void> {
  await CustomerRewardModel.updateOne(
    { _id: rewardId, status: "used", order_id: null },
    { $set: { status: "available", used_at: null } },
  ).catch(() => undefined);
}

/**
 * Builds the `spin_reward` sub-document stored on the order.
 * Pure — takes only already-validated, server-computed values.
 */
export function buildOrderSpinRewardSnapshot(
  resolved: ResolvedSpinReward,
  originalSubtotal: number,
) {
  const { reward, evaluation } = resolved;

  return {
    customer_reward_id: reward._id,
    reward_code: reward.reward_code,
    campaign_id: reward.campaign_id,
    campaign_name: reward.campaign_name,
    reward_type: evaluation.reward_type as
      | "percentage"
      | "fixed"
      | "free_product"
      | "free_shipping",
    reward_label: evaluation.label,
    discount_amount: evaluation.discount_amount,
    free_delivery: evaluation.free_delivery,
    original_subtotal: originalSubtotal,
    free_product_id: reward.snapshot.product_id || null,
    free_product_title: reward.snapshot.product_title,
    free_product_quantity: evaluation.free_quantity || 0,
  };
}
