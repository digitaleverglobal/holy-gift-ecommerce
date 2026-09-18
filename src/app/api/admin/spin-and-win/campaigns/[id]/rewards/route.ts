import type { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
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
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { requireManageSpinAndWin } from "@/features/admin/spin-and-win/lib/permissions";
import { rewardInputSchema } from "@/features/admin/spin-and-win/validation/spinAndWin.validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/spin-and-win/campaigns/[id]/rewards
 * Adds a reward segment to a campaign.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    const input = rewardInputSchema.parse(await request.json());
    await connectToDatabase();

    const campaign = await SpinCampaignModel.findById(params.id);
    if (!campaign) throw new NotFoundError("Campaign not found");

    // Verify the giveaway product exists and is sellable.
    if (input.reward_type === "free_product" && input.product_id) {
      const product = await ProductModel.findById(input.product_id)
        .select("_id status")
        .lean<{ status?: string } | null>();
      if (!product) throw new BadRequestError("Selected product was not found");
      if (product.status !== "active") {
        throw new BadRequestError("Selected product is not active");
      }
    }

    const reward = await SpinRewardModel.create({
      ...input,
      campaign_id: campaign._id,
      product_id:
        input.reward_type === "free_product" ? input.product_id : null,
    });

    return createSuccessResponse(
      { reward: reward.toJSON() },
      StatusCodes.CREATED,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
