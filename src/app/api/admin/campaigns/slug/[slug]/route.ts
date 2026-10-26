import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Await params and extract slug
    const { slug } = await params;

    if (!slug) {
      throw new BadRequestError("Campaign slug is required");
    }

    // Connect to database
    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Find campaign by slug and populate product variants
    const campaign = await CampaignModel.findOne({ slug })
      .populate({
        path: "product_variants",
        select: "SKU regular_price special_price product_id stock",
        populate: {
          path: "product_id",
          select: "title images category_id slug",
        },
      })
      .populate({
        path: "gift_product.variant_id",
        select: "SKU regular_price special_price product_id",
        populate: {
          path: "product_id",
          select: "title images slug",
        },
      })
      .lean();

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    return createSuccessResponse(campaign);
  } catch (error) {
    return handleApiError(error);
  }
}
