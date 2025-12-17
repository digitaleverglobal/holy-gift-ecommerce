import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { NotFoundError } from "@/lib/errors/custom-errors";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Connect to database
    await connectToDatabase();

    // Extract slug from params
    const { slug } = await params;

    // Find the product by slug first
    const product = (await ProductModel.findOne({ slug }).lean()) as any;
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    // Find all variants for this product
    const productVariants = await ProductVariantModel.find({
      product_id: product._id,
    }).lean();

    if (productVariants.length === 0) {
      return createSuccessResponse({
        campaigns: [],
        product: {
          _id: product._id,
          title: product.title,
          slug: product.slug,
        },
        message: "No variants found for this product",
      });
    }

    const variantIds = productVariants.map((v) => v._id);

    // Find active campaigns that contain any of this product's variants
    const campaigns = await CampaignModel.find({
      status: "active",
      ending_date: { $gte: new Date() }, // Only non-expired campaigns
      product_variants: { $in: variantIds },
    })
      .sort({ created_at: -1 }) // Most recent first - for "immediate" priority
      .populate({
        path: "product_variants",
        select: "SKU regular_price special_price stock product_id",
        populate: {
          path: "product_id",
          select:
            "title slug images category_id brand regular_price special_price",
          populate: [
            { path: "category_id", select: "title slug" },
            { path: "brand", select: "title" },
          ],
        },
      })
      .lean();

    if (campaigns.length === 0) {
      return createSuccessResponse({
        campaigns: [],
        product: {
          _id: product._id,
          title: product.title,
          slug: product.slug,
        },
        message: "No active campaigns found for this product",
      });
    }

    // Transform campaigns data for frontend consumption (include attributes)
    const transformedCampaigns = await Promise.all(
      campaigns.map(async (campaign: any) => {
        const products = await Promise.all(
          (campaign.product_variants || []).map(async (variant: any) => {
            if (!variant.product_id) return null;

            // Find variant attribute mappings for this variant
            const variantAttributes = await VariantAttributeModel.find({
              variant_id: variant._id,
            }).lean();

            const attributeItemIds = (variantAttributes || [])
              .map((va: any) => va.attribute_item_id)
              .filter(Boolean);

            let attributeNames: string[] = [];
            if (attributeItemIds.length > 0) {
              const attributeItems = await AttributeItemModel.find({
                _id: { $in: attributeItemIds },
              })
                .select("item_name")
                .lean();

              attributeNames = (attributeItems || []).map(
                (ai: any) => ai.item_name
              );
            }

            return {
              variant_id: variant._id,
              sku: variant.SKU,
              variant_price: {
                regular: variant.regular_price,
                special: variant.special_price,
              },
              stock: variant.stock,
              attribute: attributeNames,
              product: {
                _id: variant.product_id._id,
                title: variant.product_id.title,
                slug: variant.product_id.slug,
                images: variant.product_id.images || [],
                category: variant.product_id.category_id
                  ? {
                      _id: variant.product_id.category_id._id,
                      title: variant.product_id.category_id.title,
                      slug: variant.product_id.category_id.slug,
                    }
                  : null,
                brand: variant.product_id.brand
                  ? {
                      _id: variant.product_id.brand._id,
                      title: variant.product_id.brand.title,
                    }
                  : null,
                price: {
                  regular: variant.product_id.regular_price,
                  special: variant.product_id.special_price,
                },
              },
            };
          })
        );

        return {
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
          products: (products || []).filter((product: any) => product !== null), // Remove any null products
        };
      })
    );

    console.log("Transformed Campaigns:", transformedCampaigns[0].products);

    // Find the "immediate" campaign (most recent one)
    const immediateCampaign =
      transformedCampaigns.length > 0 ? transformedCampaigns[0] : null;

    const response = {
      campaigns: transformedCampaigns,
      immediate_campaign: immediateCampaign,
      product: {
        _id: product._id,
        title: product.title,
        slug: product.slug,
      },
      total: transformedCampaigns.length,
      meta: {
        fetched_at: new Date().toISOString(),
        filter_criteria: {
          status: "active",
          not_expired: true,
          contains_product_variants: variantIds.length,
        },
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    console.error("Product Campaigns API Error:", error);
    console.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack available"
    );
    return handleApiError(error);
  }
}
