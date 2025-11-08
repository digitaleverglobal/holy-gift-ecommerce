import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateCampaignSchema } from "@/features/admin/campaigns/validation/campaign.validation";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import {
  updateCampaignedProductStatus,
  removeCampaignedProductStatus,
} from "@/features/admin/campaigns/lib/utils/campaignProductUtils";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid campaign ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find campaign by ID and populate product variants
    const campaign = await CampaignModel.findById(id)
      .populate({
        path: "product_variants",
        select: "SKU regular_price special_price product_id stock",
        populate: {
          path: "product_id",
          select: "title images category_id",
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

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid campaign ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateCampaignSchema);

    // Connect to database
    await connectToDatabase();

    // Check if titles are being updated and already exist
    if (updateData.titles) {
      const existingCampaign = await CampaignModel.findOne({
        titles: { $in: updateData.titles },
        _id: { $ne: id },
      });

      if (existingCampaign) {
        throw new BadRequestError("One or more campaign titles already exist");
      }
    }

    // Get the existing campaign to compare product variants
    const existingCampaign = await CampaignModel.findById(id);
    if (!existingCampaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Update campaign
    const campaign = await CampaignModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Handle product variant updates if product_variants field is being updated
    if (updateData.product_variants) {
      const oldVariantIds = existingCampaign.product_variants || [];
      const newVariantIds = updateData.product_variants;

      // Convert to strings for easier comparison
      const oldVariantIdsStr = oldVariantIds.map(
        (id: mongoose.Types.ObjectId | string) => id.toString()
      );
      const newVariantIdsStr = newVariantIds; // Already strings from validation

      // Find added and removed variants
      const addedVariants = newVariantIds.filter(
        (id: string) => !oldVariantIdsStr.includes(id)
      );
      const removedVariants = oldVariantIds.filter(
        (id: mongoose.Types.ObjectId | string) =>
          !newVariantIdsStr.includes(id.toString())
      );

      // Update campaigned status for added variants
      if (addedVariants.length > 0) {
        await updateCampaignedProductStatus(addedVariants);
      }

      // Remove campaigned status for removed variants (if they're not in other campaigns)
      if (removedVariants.length > 0) {
        await removeCampaignedProductStatus(removedVariants);
      }
    }

    return createSuccessResponse(campaign.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid campaign ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get campaign before deletion to access product variants
    const campaign = await CampaignModel.findById(id);

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Store product variants before deletion
    const variantIds = campaign.product_variants || [];

    // Delete campaign
    await CampaignModel.findByIdAndDelete(id);

    // Remove campaigned status from products if they're not in other campaigns
    if (variantIds.length > 0) {
      await removeCampaignedProductStatus(variantIds);
    }

    return createSuccessResponse({ message: "Campaign deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
