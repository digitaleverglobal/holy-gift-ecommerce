import type { NextRequest } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { normalizeBdPhone } from "@/features/admin/spin-and-win/lib/phone";
import {
  evaluateRewardForCart,
  findRedeemableReward,
} from "@/features/admin/spin-and-win/lib/rewardCalculation";

// ═══════════════════════════════════════════════════════════════
// POST /api/spin-and-win/reward
// ═══════════════════════════════════════════════════════════════
// Checkout preview: "does this phone number have a reward, and what is
// it worth for this exact cart?"
//
// Every number in the response is computed here from database prices.
// The browser sends only variant ids and quantities — never a price and
// never a discount. Order creation re-runs the identical evaluation, so
// tampering with this response changes nothing that gets charged.

export const dynamic = "force-dynamic";

const rewardLookupSchema = z.object({
  phone: z.string().trim().min(1, "Phone number is required"),
  reward_code: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        product_variant_id: z.string(),
        quantity: z.number().int().positive().max(1000),
      }),
    )
    .default([]),
});

export async function POST(request: NextRequest) {
  try {
    const input = rewardLookupSchema.parse(await request.json());

    const phone = normalizeBdPhone(input.phone);
    if (!phone) {
      // Not an error — the customer is probably still typing.
      return createSuccessResponse({ reward: null });
    }

    await connectToDatabase();

    const reward = await findRedeemableReward(phone, input.reward_code);
    if (!reward) {
      return createSuccessResponse({ reward: null });
    }

    const evaluation = await evaluateRewardForCart(reward, input.items);

    // `applies_to_variant_id` / `free_quantity` are internal plumbing for
    // order creation; the browser has no use for them.
    const { applies_to_variant_id, free_quantity, ...publicEvaluation } =
      evaluation;

    return createSuccessResponse(
      { reward: publicEvaluation },
      StatusCodes.OK,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
