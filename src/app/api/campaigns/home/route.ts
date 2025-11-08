import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";

export async function GET(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();
    console.log("Connected to database successfully for home campaigns");

    // Get query parameters for optional filtering
    const searchParams = new URL(request.url).searchParams;
    const limit = parseInt(searchParams.get("limit") || "10");
    const sortBy = searchParams.get("sort") || "created_at";
    const order = searchParams.get("order") || "desc";

    // Build filter for active campaigns shown on home page
    const filter = {
      status: "active",
      is_show_home_page: true,
      ending_date: { $gte: new Date() }, // Only campaigns that haven't expired
    };

    // Build sort object
    const sortObj: Record<string, 1 | -1> = {
      [sortBy]: order === "asc" ? 1 : -1,
    };

    console.log("Fetching home campaigns with filter:", filter);
    console.log("Sort object:", sortObj);
    console.log("Limit:", limit);

    // Fetch active campaigns for home page with populated product variants
    const campaigns = await CampaignModel.find(filter)
      .sort(sortObj)
      .limit(limit)
      .populate({
        path: "product_variants",
        select: "SKU regular_price special_price stock product_id",
        populate: {
          path: "product_id",
          select:
            "title slug images category description regular_price special_price",
        },
      })
      .lean();

    console.log("Home campaigns fetched successfully:", campaigns.length);

    // Transform data for better frontend consumption
    const transformedCampaigns = campaigns.map((campaign: any) => ({
      _id: campaign._id,
      titles: campaign.titles || [],
      cover_content_type: campaign.cover_content_type,
      cover_images: campaign.cover_images || [],
      cover_youtube_urls: campaign.cover_youtube_urls || [],
      gallery_sections: campaign.gallery_sections || [],
      gallery_images: campaign.gallery_images || [],
      gallery_image_titles: campaign.gallery_image_titles || [],
      ending_date: campaign.ending_date,
      status: campaign.status,
      is_show_home_page: campaign.is_show_home_page,
      views: campaign.views || 0,
      clicks: campaign.clicks || 0,
      conversion_count: campaign.conversion_count || 0,
      created_at: campaign.created_at,
      updated_at: campaign.updated_at,
      products: (campaign.product_variants || [])
        .map((variant: any) => ({
          variant_id: variant._id,
          sku: variant.SKU,
          variant_price: {
            regular: variant.regular_price,
            special: variant.special_price,
          },
          stock: variant.stock,
          product: variant.product_id
            ? {
                _id: variant.product_id._id,
                title: variant.product_id.title,
                slug: variant.product_id.slug,
                images: variant.product_id.images || [],
                category: variant.product_id.category,
                description: variant.product_id.description,
                price: {
                  regular: variant.product_id.regular_price,
                  special: variant.product_id.special_price,
                },
              }
            : null,
        }))
        .filter((product: any) => product.product !== null), // Remove any null products
    }));

    const response = {
      campaigns: transformedCampaigns,
      total: transformedCampaigns.length,
      meta: {
        fetched_at: new Date().toISOString(),
        filter_criteria: {
          status: "active",
          is_show_home_page: true,
          not_expired: true,
        },
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    console.error("Home Campaigns API Error:", error);
    console.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack available"
    );
    return handleApiError(error);
  }
}
