import mongoose from "mongoose";
import { SpinModel } from "../schema/spin.schema";
import { SpinCampaignModel } from "../schema/spinCampaign.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { ISpinCampaign } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// ELIGIBILITY + ANTI-ABUSE
// ═══════════════════════════════════════════════════════════════
// Every rule here is enforced on the server. The browser's localStorage
// only controls whether the modal auto-opens — it can never grant a spin.

export interface EligibilityContext {
  campaign: ISpinCampaign;
  phone: string;
  customerId?: mongoose.Types.ObjectId | null;
  isLoggedIn: boolean;
  deviceId?: string;
}

export interface EligibilityResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Loads the campaign that is currently live: active, and within its
 * start/end window. Returns null when Spin & Win is effectively off.
 */
export async function getRunningCampaign(): Promise<ISpinCampaign | null> {
  const now = new Date();
  const campaign = await SpinCampaignModel.findOne({
    status: "active",
    $and: [
      { $or: [{ start_at: null }, { start_at: { $lte: now } }] },
      { $or: [{ end_at: null }, { end_at: { $gte: now } }] },
    ],
  })
    .sort({ created_at: -1 })
    .lean<ISpinCampaign | null>();

  return campaign;
}

/** Checks the campaign's audience rule against this visitor. */
async function checkAudience(
  ctx: EligibilityContext,
): Promise<EligibilityResult> {
  const { campaign, customerId, isLoggedIn } = ctx;

  switch (campaign.audience) {
    case "logged_in":
      return isLoggedIn
        ? { allowed: true }
        : { allowed: false, reason: "Please log in to spin the wheel." };

    case "guest":
      return !isLoggedIn
        ? { allowed: true }
        : {
            allowed: false,
            reason: "This campaign is for guest visitors only.",
          };

    case "new_customers": {
      if (!customerId) return { allowed: true }; // no history = new
      const orderCount = await OrderModel.countDocuments({
        customer: customerId,
      });
      return orderCount === 0
        ? { allowed: true }
        : {
            allowed: false,
            reason: "This campaign is for first-time customers only.",
          };
    }

    case "existing_customers": {
      if (!customerId) {
        return {
          allowed: false,
          reason: "This campaign is for returning customers only.",
        };
      }
      const orderCount = await OrderModel.countDocuments({
        customer: customerId,
      });
      return orderCount > 0
        ? { allowed: true }
        : {
            allowed: false,
            reason: "This campaign is for returning customers only.",
          };
    }

    case "everyone":
    default:
      return { allowed: true };
  }
}

/** Minimum order count / lifetime spend thresholds. */
async function checkPurchaseHistory(
  ctx: EligibilityContext,
): Promise<EligibilityResult> {
  const { campaign, customerId } = ctx;

  const needsOrders = campaign.min_previous_orders > 0;
  const needsSpend = campaign.min_total_purchase > 0;
  if (!needsOrders && !needsSpend) return { allowed: true };

  if (!customerId) {
    return {
      allowed: false,
      reason: "This campaign is only available to existing customers.",
    };
  }

  if (needsOrders) {
    const orderCount = await OrderModel.countDocuments({
      customer: customerId,
    });
    if (orderCount < campaign.min_previous_orders) {
      return {
        allowed: false,
        reason: `You need at least ${campaign.min_previous_orders} previous order(s) to spin.`,
      };
    }
  }

  if (needsSpend) {
    const [totals] = await OrderModel.aggregate([
      { $match: { customer: customerId } },
      { $group: { _id: null, total: { $sum: "$grand_total" } } },
    ]);
    const spent = totals?.total || 0;
    if (spent < campaign.min_total_purchase) {
      return {
        allowed: false,
        reason: `This campaign requires ৳${campaign.min_total_purchase} of previous purchases.`,
      };
    }
  }

  return { allowed: true };
}

/** Spin-count limits and cooldown, all counted from the Spin ledger. */
async function checkSpinLimits(
  ctx: EligibilityContext,
): Promise<EligibilityResult> {
  const { campaign, phone, customerId } = ctx;
  const campaignId = campaign._id;

  if (campaign.max_spins_per_phone > 0) {
    const count = await SpinModel.countDocuments({
      campaign_id: campaignId,
      phone,
    });
    if (count >= campaign.max_spins_per_phone) {
      return {
        allowed: false,
        reason:
          campaign.max_spins_per_phone === 1
            ? "You have already used your spin for this campaign."
            : `You have used all ${campaign.max_spins_per_phone} of your spins.`,
      };
    }
  }

  if (campaign.max_spins_per_customer > 0 && customerId) {
    const count = await SpinModel.countDocuments({
      campaign_id: campaignId,
      customer_id: customerId,
    });
    if (count >= campaign.max_spins_per_customer) {
      return {
        allowed: false,
        reason: "You have used all the spins on your account.",
      };
    }
  }

  if (campaign.max_spins_per_day > 0) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const count = await SpinModel.countDocuments({
      campaign_id: campaignId,
      phone,
      created_at: { $gte: dayAgo },
    });
    if (count >= campaign.max_spins_per_day) {
      return {
        allowed: false,
        reason: "You have reached today's spin limit. Try again tomorrow.",
      };
    }
  }

  if (campaign.cooldown_hours > 0) {
    const lastSpin = await SpinModel.findOne({
      campaign_id: campaignId,
      phone,
    })
      .sort({ created_at: -1 })
      .select("created_at")
      .lean<{ created_at: Date } | null>();

    if (lastSpin) {
      const nextAllowed = new Date(
        new Date(lastSpin.created_at).getTime() +
          campaign.cooldown_hours * 60 * 60 * 1000,
      );
      if (nextAllowed > new Date()) {
        const hoursLeft = Math.ceil(
          (nextAllowed.getTime() - Date.now()) / (60 * 60 * 1000),
        );
        return {
          allowed: false,
          reason: `Please wait ${hoursLeft} more hour(s) before spinning again.`,
        };
      }
    }
  }

  return { allowed: true };
}

/**
 * Runs every eligibility and anti-abuse rule for a spin attempt.
 * Short-circuits on the first failure so the visitor gets one clear reason.
 */
export async function checkSpinEligibility(
  ctx: EligibilityContext,
): Promise<EligibilityResult> {
  const { campaign, isLoggedIn } = ctx;

  if (!campaign.allow_guest_spin && !isLoggedIn) {
    return {
      allowed: false,
      reason: "Please log in to spin the wheel.",
    };
  }

  const audience = await checkAudience(ctx);
  if (!audience.allowed) return audience;

  const history = await checkPurchaseHistory(ctx);
  if (!history.allowed) return history;

  return checkSpinLimits(ctx);
}
