import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { SpinRewardModel } from "@/features/admin/spin-and-win/schema/spinReward.schema";
import { getRunningCampaign } from "@/features/admin/spin-and-win/lib/spinEligibility";
import { getSegmentImageCoverage } from "@/features/admin/spin-and-win/lib/segmentImages";
import type {
  PublicSpinCampaign,
  PublicSpinSegment,
} from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// GET /api/spin-and-win/campaign
// ═══════════════════════════════════════════════════════════════
// Public config for the customer-facing modal. Deliberately omits
// probability weights and stock levels — exposing those would let a
// visitor work out which segments are worth farming.
//
// Returns { campaign: null } when the feature is off, which the
// launcher treats as "render nothing".

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();

    const campaign = await getRunningCampaign();
    if (!campaign) {
      return NextResponse.json({ success: true, data: { campaign: null } });
    }

    const rewards = await SpinRewardModel.find({
      campaign_id: campaign._id,
      is_active: true,
    })
      .sort({ sort_order: 1, created_at: 1 })
      .lean();

    // A wheel needs at least two segments to be meaningful.
    if (rewards.length < 2) {
      return NextResponse.json({ success: true, data: { campaign: null } });
    }

    // Artwork is served only when every segment has some. Activation
    // already enforces this, but a segment deactivated afterwards can
    // still leave the set mixed — falling back to a text-only wheel
    // looks deliberate, where a half-illustrated one looks broken.
    const { isComplete: showImages } = getSegmentImageCoverage(rewards as any);

    const segments: PublicSpinSegment[] = rewards.map((reward: any) => ({
      id: String(reward._id),
      label: reward.label,
      reward_type: reward.reward_type,
      segment_color: reward.segment_color,
      image_url: showImages ? reward.image_url : undefined,
    }));

    const payload: PublicSpinCampaign = {
      id: String(campaign._id),
      display_badge: campaign.display_badge,
      display_title: campaign.display_title,
      display_subtitle: campaign.display_subtitle,
      terms: campaign.terms,
      auto_open: campaign.auto_open,
      open_delay_seconds: campaign.open_delay_seconds,
      page_target: campaign.page_target,
      target_product_slugs: campaign.target_product_slugs || [],
      display_frequency: campaign.display_frequency,
      display_period_hours: campaign.display_period_hours,
      reopen_after_close: campaign.reopen_after_close,
      show_on_mobile: campaign.show_on_mobile,
      show_on_desktop: campaign.show_on_desktop,
      allow_guest_spin: campaign.allow_guest_spin,
      segments,
    };

    return NextResponse.json({ success: true, data: { campaign: payload } });
  } catch (error) {
    console.error("Failed to load spin campaign:", error);
    // Never let this break page render — the modal simply stays hidden.
    return NextResponse.json({ success: true, data: { campaign: null } });
  }
}
