import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { SpinCampaignModel } from "@/features/admin/spin-and-win/schema/spinCampaign.schema";
import { SpinRewardModel } from "@/features/admin/spin-and-win/schema/spinReward.schema";
import { SpinModel } from "@/features/admin/spin-and-win/schema/spin.schema";
import {
  requireManageSpinAndWin,
  requireViewSpinAndWin,
} from "@/features/admin/spin-and-win/lib/permissions";
import {
  getSegmentImageCoverage,
  getSegmentImageError,
} from "@/features/admin/spin-and-win/lib/segmentImages";
import { parseProductSlugList } from "@/features/admin/spin-and-win/lib/pageTargeting";
import {
  SPIN_AUDIENCES,
  SPIN_CAMPAIGN_STATUSES,
  SPIN_DISPLAY_FREQUENCIES,
  SPIN_PAGE_TARGETS,
} from "@/features/admin/spin-and-win/types/spinAndWin.types";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(SPIN_CAMPAIGN_STATUSES).optional(),
  start_at: z.string().datetime().nullable().optional(),
  end_at: z.string().datetime().nullable().optional(),

  display_badge: z.string().trim().max(40).optional().or(z.literal("")),
  display_title: z.string().trim().min(2).max(120).optional(),
  display_subtitle: z.string().trim().max(300).optional().or(z.literal("")),
  terms: z.string().trim().max(2000).optional().or(z.literal("")),

  auto_open: z.boolean().optional(),
  open_delay_seconds: z.number().int().min(0).max(600).optional(),
  page_target: z.enum(SPIN_PAGE_TARGETS).optional(),
  target_product_slugs: z.array(z.string()).optional(),
  display_frequency: z.enum(SPIN_DISPLAY_FREQUENCIES).optional(),
  display_period_hours: z.number().int().min(0).optional(),
  reopen_after_close: z.boolean().optional(),
  show_on_mobile: z.boolean().optional(),
  show_on_desktop: z.boolean().optional(),

  audience: z.enum(SPIN_AUDIENCES).optional(),
  min_previous_orders: z.number().int().min(0).optional(),
  min_total_purchase: z.number().min(0).optional(),

  allow_guest_spin: z.boolean().optional(),
  max_spins_per_phone: z.number().int().min(0).optional(),
  max_spins_per_customer: z.number().int().min(0).optional(),
  max_spins_per_day: z.number().int().min(0).optional(),
  cooldown_hours: z.number().int().min(0).optional(),

  auto_apply: z.boolean().optional(),
  allow_coupon_stacking: z.boolean().optional(),
  reward_validity_hours: z.number().int().min(1).optional(),
});

/** GET — campaign with its reward segments. */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireViewSpinAndWin();

    await connectToDatabase();

    const campaign = await SpinCampaignModel.findById(params.id).lean();
    if (!campaign) throw new NotFoundError("Campaign not found");

    const rewards = await SpinRewardModel.find({ campaign_id: params.id })
      .populate("product_id", "title")
      .sort({ sort_order: 1, created_at: 1 })
      .lean();

    return createSuccessResponse({
      campaign: { ...campaign, id: (campaign as any)._id },
      rewards: rewards.map((reward: any) => ({
        ...reward,
        id: reward._id,
        remaining_quantity:
          reward.total_quantity === null || reward.total_quantity === undefined
            ? null
            : Math.max(0, reward.total_quantity - (reward.issued_count || 0)),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT — update campaign config.
 *
 * Activating a campaign is gated on it having at least two active
 * segments, so a live wheel always has something to land on.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    const input = updateSchema.parse(await request.json());
    await connectToDatabase();

    if (input.status === "active") {
      const activeSegments = await SpinRewardModel.find({
        campaign_id: params.id,
        is_active: true,
      })
        .select("label image_url probability_weight")
        .lean<
          {
            label: string;
            image_url?: string;
            probability_weight: number;
          }[]
        >();

      if (activeSegments.length < 2) {
        throw new BadRequestError(
          "Add at least 2 active reward segments before activating this campaign.",
        );
      }

      const totalWeight = activeSegments.reduce(
        (sum, segment) => sum + (segment.probability_weight || 0),
        0,
      );
      if (totalWeight <= 0) {
        throw new BadRequestError(
          "At least one active segment must have a probability greater than 0.",
        );
      }

      // Artwork is all-or-nothing, so a half-illustrated wheel can never
      // reach a customer. Editing stays free; only going live is gated.
      const imageError = getSegmentImageError(
        getSegmentImageCoverage(activeSegments),
      );
      if (imageError) throw new BadRequestError(imageError);
    }

    const update: Record<string, unknown> = { ...input };
    if (input.target_product_slugs) {
      // Normalised on the way in so a pasted URL and a bare slug match.
      update.target_product_slugs = parseProductSlugList(
        input.target_product_slugs.join("\n"),
      );
    }
    if ("start_at" in input) {
      update.start_at = input.start_at ? new Date(input.start_at) : null;
    }
    if ("end_at" in input) {
      update.end_at = input.end_at ? new Date(input.end_at) : null;
    }

    const campaign = await SpinCampaignModel.findByIdAndUpdate(
      params.id,
      { $set: update },
      { new: true, runValidators: true },
    );
    if (!campaign) throw new NotFoundError("Campaign not found");

    // Only one campaign may run at a time — deactivate the others so the
    // storefront never has to guess which wheel to show.
    if (input.status === "active") {
      await SpinCampaignModel.updateMany(
        { _id: { $ne: campaign._id }, status: "active" },
        { $set: { status: "inactive" } },
      );
    }

    return createSuccessResponse({ campaign: campaign.toJSON() });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE — removes a campaign and its segments.
 *
 * Refused once anyone has spun, because deleting would orphan issued
 * rewards and destroy the audit trail. Deactivate instead.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    await connectToDatabase();

    const spinCount = await SpinModel.countDocuments({ campaign_id: params.id });
    if (spinCount > 0) {
      throw new BadRequestError(
        `This campaign has ${spinCount} recorded spin(s) and cannot be deleted. Set its status to Inactive instead.`,
      );
    }

    const campaign = await SpinCampaignModel.findByIdAndDelete(params.id);
    if (!campaign) throw new NotFoundError("Campaign not found");

    await SpinRewardModel.deleteMany({ campaign_id: params.id });

    return createSuccessResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
