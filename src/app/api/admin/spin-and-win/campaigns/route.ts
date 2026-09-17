import type { NextRequest } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { SpinCampaignModel } from "@/features/admin/spin-and-win/schema/spinCampaign.schema";
import { SpinRewardModel } from "@/features/admin/spin-and-win/schema/spinReward.schema";
import {
  requireManageSpinAndWin,
  requireViewSpinAndWin,
} from "@/features/admin/spin-and-win/lib/permissions";
import {
  SPIN_AUDIENCES,
  SPIN_CAMPAIGN_STATUSES,
  SPIN_DISPLAY_FREQUENCIES,
  SPIN_PAGE_TARGETS,
} from "@/features/admin/spin-and-win/types/spinAndWin.types";
import { parseProductSlugList } from "@/features/admin/spin-and-win/lib/pageTargeting";

export const dynamic = "force-dynamic";

const campaignSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(SPIN_CAMPAIGN_STATUSES).default("inactive"),
  start_at: z.string().datetime().nullable().optional(),
  end_at: z.string().datetime().nullable().optional(),

  display_badge: z.string().trim().max(40).optional().or(z.literal("")),
  display_title: z.string().trim().min(2).max(120),
  display_subtitle: z.string().trim().max(300).optional().or(z.literal("")),
  terms: z.string().trim().max(2000).optional().or(z.literal("")),

  auto_open: z.boolean().default(true),
  open_delay_seconds: z.number().int().min(0).max(600).default(5),
  page_target: z.enum(SPIN_PAGE_TARGETS).default("homepage"),
  // Normalised here so a pasted URL and a bare slug are stored alike.
  target_product_slugs: z
    .array(z.string())
    .default([])
    .transform((slugs) => parseProductSlugList(slugs.join("\n"))),
  display_frequency: z.enum(SPIN_DISPLAY_FREQUENCIES).default("once_per_session"),
  display_period_hours: z.number().int().min(0).default(24),
  reopen_after_close: z.boolean().default(false),
  show_on_mobile: z.boolean().default(true),
  show_on_desktop: z.boolean().default(true),

  audience: z.enum(SPIN_AUDIENCES).default("everyone"),
  min_previous_orders: z.number().int().min(0).default(0),
  min_total_purchase: z.number().min(0).default(0),

  allow_guest_spin: z.boolean().default(true),
  max_spins_per_phone: z.number().int().min(0).default(1),
  max_spins_per_customer: z.number().int().min(0).default(0),
  max_spins_per_day: z.number().int().min(0).default(0),
  cooldown_hours: z.number().int().min(0).default(0),

  auto_apply: z.boolean().default(true),
  allow_coupon_stacking: z.boolean().default(false),
  reward_validity_hours: z.number().int().min(1).default(720),
});

/**
 * GET /api/admin/spin-and-win/campaigns
 * Lists campaigns with their segment counts.
 */
export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireViewSpinAndWin();

    await connectToDatabase();

    const campaigns = await SpinCampaignModel.find()
      .sort({ created_at: -1 })
      .lean();

    // Attach segment counts without an N+1 loop.
    const counts = await SpinRewardModel.aggregate([
      { $group: { _id: "$campaign_id", total: { $sum: 1 } } },
    ]);
    const countMap = new Map(
      counts.map((c: any) => [String(c._id), c.total as number]),
    );

    return createSuccessResponse({
      campaigns: campaigns.map((campaign: any) => ({
        ...campaign,
        id: campaign._id,
        reward_count: countMap.get(String(campaign._id)) || 0,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/spin-and-win/campaigns
 * Creates a campaign. Activating it is a separate, explicit update so a
 * half-configured wheel can never go live by accident.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    const input = campaignSchema.parse(await request.json());
    await connectToDatabase();

    const campaign = await SpinCampaignModel.create({
      ...input,
      start_at: input.start_at ? new Date(input.start_at) : null,
      end_at: input.end_at ? new Date(input.end_at) : null,
      created_by: session.user._id,
    });

    return createSuccessResponse(
      { campaign: campaign.toJSON() },
      StatusCodes.CREATED,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
