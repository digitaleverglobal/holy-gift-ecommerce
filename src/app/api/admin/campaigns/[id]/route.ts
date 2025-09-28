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

    // Check if title is being updated and already exists
    if (updateData.title) {
      const existingCampaign = await CampaignModel.findOne({
        title: {
          $regex: new RegExp(
            `^${updateData.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            "i"
          ),
        },
        _id: { $ne: id },
      });

      if (existingCampaign) {
        throw new BadRequestError("Campaign title already exists");
      }
    }

    // Update campaign
    const campaign = await CampaignModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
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

    // Delete campaign
    const campaign = await CampaignModel.findByIdAndDelete(id);

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    return createSuccessResponse({ message: "Campaign deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
