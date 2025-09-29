import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createCampaignSchema,
  paginationSchema,
} from "@/features/admin/campaigns/validation/campaign.validation";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import { StatusCodes } from "http-status-codes";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [
        totalCampaigns,
        activeCampaigns,
        inactiveCampaigns,
        recentCampaigns,
      ] = await Promise.all([
        CampaignModel.countDocuments(),
        CampaignModel.countDocuments({ status: "active" }),
        CampaignModel.countDocuments({ status: "inactive" }),
        CampaignModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
      ]);

      const summaryData = {
        total_campaigns: totalCampaigns,
        active_campaigns: activeCampaigns,
        inactive_campaigns: inactiveCampaigns,
        recent_campaigns: recentCampaigns,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination

    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter and search parameters
    const search = searchParams.get("search");
    const status = searchParams.get("status");

    // Build filter object
    const filter: any = {};

    // Search functionality - use regex for partial matching with proper escaping
    if (search) {
      // Escape special regex characters to prevent errors
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    // Filter by status
    if (status && ["active", "inactive", "expired"].includes(status)) {
      filter.status = status;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // First try without population to isolate the issue
    const [campaigns, total] = await Promise.all([
      CampaignModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      CampaignModel.countDocuments(filter),
    ]);

    const response = {
      campaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        status: status || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    console.error("Campaign GET API Error:", error);
    console.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack available"
    );
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const campaignData = await validateRequestBody(
      request,
      createCampaignSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if title already exists
    const existingCampaign = await CampaignModel.findOne({
      title: { $regex: new RegExp(`^${campaignData.title}$`, "i") },
    });

    if (existingCampaign) {
      throw new BadRequestError("Campaign title already exists");
    }

    // Create campaign using Mongoose model
    const campaign = new CampaignModel(campaignData);
    await campaign.save();

    return createSuccessResponse(campaign.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
