import type { NextRequest } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { SpinRewardModel } from "@/features/admin/spin-and-win/schema/spinReward.schema";
import { SpinModel } from "@/features/admin/spin-and-win/schema/spin.schema";
import { normalizeBdPhone } from "@/features/admin/spin-and-win/lib/phone";
import {
  checkSpinEligibility,
  getRunningCampaign,
} from "@/features/admin/spin-and-win/lib/spinEligibility";
import {
  issueCustomerReward,
  releaseRewardStock,
  selectReward,
} from "@/features/admin/spin-and-win/lib/rewardEngine";
import { NON_WINNING_REWARD_TYPES } from "@/features/admin/spin-and-win/types/spinAndWin.types";
import type { SpinResult } from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// POST /api/spin-and-win/spin
// ═══════════════════════════════════════════════════════════════
// The backend picks the reward. The response tells the browser which
// segment index to animate to — the wheel is presentation only.
//
// Order of operations matters: eligibility → atomic stock claim →
// persist the spin → issue the reward. If issuing fails after stock was
// claimed, the unit is released so it is not silently lost.

export const dynamic = "force-dynamic";

const spinSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(100, "Name is too long"),
  phone: z.string().trim().min(1, "Mobile number is required"),
  device_id: z.string().max(200).optional(),
  session_id: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = spinSchema.parse(body);

    const phone = normalizeBdPhone(input.phone);
    if (!phone) {
      return createSuccessResponse(
        { spun: false, message: "Please enter a valid Bangladeshi mobile number." },
        StatusCodes.BAD_REQUEST,
        "Invalid mobile number",
      );
    }

    await connectToDatabase();

    const campaign = await getRunningCampaign();
    if (!campaign) {
      return createSuccessResponse(
        { spun: false, message: "Spin & Win is not available right now." },
        StatusCodes.BAD_REQUEST,
        "No active campaign",
      );
    }

    // ── Identify the customer (reuses the existing customer record) ──
    const session = await getServerAuthSession();
    const isLoggedIn = Boolean(session?.user);
    const existingCustomer = await CustomerModel.findOne({ phone }).select(
      "_id name",
    );

    // ── Eligibility + anti-abuse, all server-side ──────────────────
    const eligibility = await checkSpinEligibility({
      campaign,
      phone,
      customerId: existingCustomer?._id || null,
      isLoggedIn,
      deviceId: input.device_id,
    });

    if (!eligibility.allowed) {
      return createSuccessResponse(
        { spun: false, message: eligibility.reason },
        StatusCodes.FORBIDDEN,
        eligibility.reason || "Not eligible to spin",
      );
    }

    // ── Backend picks the reward and reserves stock atomically ─────
    const selection = await selectReward(campaign._id);
    if (!selection) {
      return createSuccessResponse(
        {
          spun: false,
          message: "All rewards have been claimed. Please try again later.",
        },
        StatusCodes.BAD_REQUEST,
        "No rewards available",
      );
    }

    const { reward, stockClaimed } = selection;
    const isWinning = !NON_WINNING_REWARD_TYPES.includes(reward.reward_type);

    // Segment index must match the public campaign ordering exactly so
    // the wheel stops on the segment the customer is told they won.
    const orderedRewards = await SpinRewardModel.find({
      campaign_id: campaign._id,
      is_active: true,
    })
      .sort({ sort_order: 1, created_at: 1 })
      .select("_id")
      .lean();
    const segmentIndex = orderedRewards.findIndex(
      (r: any) => String(r._id) === String(reward._id),
    );

    // ── Upsert the customer so the reward has an owner ─────────────
    // Reuses the existing customer architecture rather than storing a
    // parallel identity. `setOnInsert` avoids clobbering a real name.
    const customer = await CustomerModel.findOneAndUpdate(
      { phone },
      {
        $set: { name: input.name },
        $setOnInsert: { phone, status: "active" },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;

    // ── Record the attempt (winning or not) ────────────────────────
    const spin = await SpinModel.create({
      campaign_id: campaign._id,
      reward_id: reward._id,
      customer_id: customer?._id || null,
      customer_name: input.name,
      phone,
      is_winning: isWinning,
      reward_type: reward.reward_type,
      reward_label: reward.label,
      ip_address: ipAddress,
      device_id: input.device_id,
      session_id: input.session_id,
      user_agent: request.headers.get("user-agent") || undefined,
    });

    // ── Issue the redeemable reward for winning segments ───────────
    let customerReward = null;
    if (isWinning) {
      try {
        customerReward = await issueCustomerReward({
          campaign,
          reward,
          spinId: spin._id,
          customerId: customer?._id || null,
          phone,
          customerName: input.name,
        });
        await SpinModel.updateOne(
          { _id: spin._id },
          { $set: { customer_reward_id: customerReward._id } },
        );
      } catch (issueError) {
        // Don't leak the reserved unit if the issue step failed.
        if (stockClaimed) await releaseRewardStock(reward._id);
        throw issueError;
      }
    }

    const snap = customerReward?.snapshot;
    const result: SpinResult = {
      spin_id: String(spin._id),
      segment_index: segmentIndex >= 0 ? segmentIndex : 0,
      segment_id: String(reward._id),
      is_winning: isWinning,
      reward_label: reward.label,
      reward_type: reward.reward_type,
      reward_code: customerReward?.reward_code,
      min_order_value: snap?.min_order_value || 0,
      expires_at: customerReward?.expires_at
        ? new Date(customerReward.expires_at).toISOString()
        : undefined,
      product_title: snap?.product_title,
      description: buildResultDescription({
        isWinning,
        rewardType: reward.reward_type,
        label: reward.label,
        minOrderValue: snap?.min_order_value || 0,
        productTitle: snap?.product_title,
      }),
    };

    return createSuccessResponse({ spun: true, result }, StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}

/** Customer-facing explanation of what they just won. */
function buildResultDescription(params: {
  isWinning: boolean;
  rewardType: string;
  label: string;
  minOrderValue: number;
  productTitle?: string;
}): string {
  const { isWinning, rewardType, label, minOrderValue, productTitle } = params;

  if (!isWinning) {
    return "Better luck next time! Keep shopping for more chances to win.";
  }

  if (rewardType === "free_product") {
    return `Add ${productTitle || "this product"} to your cart to claim your reward. Delivery charge applies.`;
  }

  if (rewardType === "free_shipping") {
    return "Your next eligible order ships free — applied automatically at checkout.";
  }

  if (minOrderValue > 0) {
    return `Minimum order ৳${minOrderValue.toLocaleString()}. This reward will apply automatically when you place an eligible order.`;
  }

  return `Your ${label} reward will apply automatically at checkout.`;
}
