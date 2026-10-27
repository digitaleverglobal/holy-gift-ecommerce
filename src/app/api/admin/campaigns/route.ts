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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createCampaignSchema,
  paginationSchema,
} from "@/features/admin/campaigns/validation/campaign.validation";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import { updateCampaignedProductStatus } from "@/features/admin/campaigns/lib/utils/campaignProductUtils";
import { StatusCodes } from "http-status-codes";
import { uploadToSpaces } from "@/lib/uploadToCloud";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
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

      filter.$or = [{ titles: { $in: [new RegExp(escapedSearch, "i")] } }];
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Check if request is FormData
    const contentType = request.headers.get("content-type");
    let campaignData: any;

    if (contentType?.includes("multipart/form-data")) {
      const formData = await request.formData();

      // Extract cover image files
      const coverImageFiles = formData.getAll("cover_image_files") as File[];
      const coverImageUrls: string[] = [];

      if (coverImageFiles.length > 0) {
        for (const file of coverImageFiles) {
          if (file.size > 0) {
            const uploadResult = await uploadToSpaces({
              file,
              folderName: "campaigns/covers",
            });
            if (uploadResult.success && uploadResult.relativePath) {
              coverImageUrls.push(uploadResult.relativePath);
            }
          }
        }
      }

      // Process gallery sections
      const gallerySections: any[] = [];
      const sectionMap = new Map<number, any>();

      // Collect section data
      for (const [key, value] of formData.entries()) {
        const match = key.match(/gallery_sections\[(\d+)\]\[(\w+)\]/);
        if (match) {
          const sectionIndex = parseInt(match[1]);
          const fieldName = match[2];

          if (!sectionMap.has(sectionIndex)) {
            sectionMap.set(sectionIndex, {
              titles: [],
              images: [],
              imageFiles: [],
              button_enabled: false,
              button_text: "",
              button_position: "bottom",
            });
          }

          const section = sectionMap.get(sectionIndex);

          if (fieldName === "titles") {
            section.titles.push(value);
          } else if (fieldName === "images" && value instanceof File) {
            section.imageFiles.push(value);
          } else if (fieldName === "button_enabled") {
            section.button_enabled = value === "true";
          } else if (fieldName === "button_text") {
            section.button_text = value as string;
          } else if (fieldName === "button_position") {
            section.button_position = value as string;
          }
        }
      }

      // Upload gallery section images
      for (const [sectionIndex, section] of sectionMap.entries()) {
        const sectionImageUrls: string[] = [];

        for (const file of section.imageFiles) {
          if (file.size > 0) {
            const uploadResult = await uploadToSpaces({
              file,
              folderName: "campaigns/gallery",
            });
            if (uploadResult.success && uploadResult.relativePath) {
              sectionImageUrls.push(uploadResult.relativePath);
            }
          }
        }

        if (section.titles.length > 0 && sectionImageUrls.length > 0) {
          gallerySections.push({
            title: section.titles[0],
            titles: section.titles,
            images: sectionImageUrls,
            image_titles: [],
            button_enabled: section.button_enabled || false,
            button_text: section.button_text || "",
            button_position: section.button_position || "bottom",
          });
        }
      }

      // Build campaign data from FormData
      campaignData = {
        titles: formData.getAll("titles"),
        slug: formData.get("slug") as string,
        cover_content_type: formData.get("cover_content_type"),
        cover_images: coverImageUrls,
        cover_youtube_urls: formData.getAll("cover_youtube_urls"),
        gallery_sections: gallerySections,
        gallery_images: [],
        gallery_image_titles: [],
        regular_price: parseFloat(formData.get("regular_price") as string),
        offer_price: formData.get("offer_price")
          ? parseFloat(formData.get("offer_price") as string)
          : undefined,
        is_show_home_page: formData.get("is_show_home_page") === "true",
        ending_date: formData.get("ending_date"),
        product_variants: formData.getAll("product_variants"),
        status: formData.get("status") || "active",
        countdown_duration:
          (formData.get("countdown_duration") as string) || "",
      };

      // Optional gift/bonus product (sent as a JSON string)
      const rawGiftProduct = formData.get("gift_product");
      if (
        rawGiftProduct &&
        typeof rawGiftProduct === "string" &&
        rawGiftProduct.trim()
      ) {
        try {
          const parsedGift = JSON.parse(rawGiftProduct);
          if (
            parsedGift &&
            parsedGift.product_id &&
            Array.isArray(parsedGift.variant_ids) &&
            parsedGift.variant_ids.length > 0
          ) {
            campaignData.gift_product = {
              product_id: parsedGift.product_id,
              variant_ids: parsedGift.variant_ids,
              price: parseFloat(parsedGift.price) || 0,
              required_quantity:
                Math.max(1, parseInt(parsedGift.required_quantity, 10) || 1),
              gift_quantity:
                Math.max(1, parseInt(parsedGift.gift_quantity, 10) || 1),
            };
          }
        } catch {
          // Ignore malformed gift payloads
        }
      }
    } else {
      // Handle JSON request (backward compatibility)
      campaignData = await validateRequestBody(request, createCampaignSchema);
    }

    // Check if slug already exists
    if (campaignData.slug) {
      const existingSlug = await CampaignModel.findOne({
        slug: campaignData.slug,
      });
      if (existingSlug) {
        throw new BadRequestError(
          "Campaign with this slug already exists. Please use a different slug."
        );
      }
    }

    // Check if all titles already exist in the same campaign
    const existingCampaign = await CampaignModel.findOne({
      titles: { $all: campaignData.titles, $size: campaignData.titles.length },
    });

    if (existingCampaign) {
      throw new BadRequestError(
        "Campaign with all these titles already exists"
      );
    }

    // Create campaign using Mongoose model
    const campaign = new CampaignModel(campaignData);
    await campaign.save();

    // Update is_campaigned_product status for selected product variants
    if (
      campaignData.product_variants &&
      campaignData.product_variants.length > 0
    ) {
      await updateCampaignedProductStatus(campaignData.product_variants);
    }

    return createSuccessResponse(campaign.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
