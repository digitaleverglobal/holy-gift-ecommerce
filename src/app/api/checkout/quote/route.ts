import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { calculateFreeDeliveryQuote } from "@/lib/delivery/freeDelivery";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";

const quoteSchema = z.object({
  items: z
    .array(
      z
        .object({
          product_id: z.string().optional(),
          product_variant_id: z.string().optional(),
          quantity: z.number().int().positive().max(1000),
        })
        .refine(
          (item) => item.product_id || item.product_variant_id,
          "Product is required",
        ),
    )
    .min(1),
  delivery_location: z.enum(["inside_dhaka", "outside_dhaka"]),
  discounted_subtotal: z.number().min(0).optional(),
  // Campaign checkout — resolves the campaign gift's special price
  campaign_id: z.string().optional(),
  // Products whose configured gift should apply to this quote
  gift_source_product_ids: z.array(z.string()).max(20).optional(),
});

/**
 * Resolves every gift override that applies to this quote — the campaign
 * gift (if any) plus product-level gifts for the given source products.
 */
async function resolveGiftOverrides(
  campaignId?: string,
  productSourceIds?: string[],
): Promise<Array<{ variant_ids: string[]; price: number }>> {
  const overrides: Array<{ variant_ids: string[]; price: number }> = [];

  if (campaignId) {
    const campaign = (await CampaignModel.findById(campaignId)
      .select("gift_product status ending_date")
      .lean()) as any;
    const gift = campaign?.gift_product;
    const variantIds: string[] = Array.isArray(gift?.variant_ids)
      ? gift.variant_ids.map((id: any) => String(id))
      : gift?.variant_id
        ? [String(gift.variant_id)]
        : [];
    if (
      variantIds.length > 0 &&
      campaign.status === "active" &&
      (!campaign.ending_date || new Date(campaign.ending_date) >= new Date())
    ) {
      overrides.push({
        variant_ids: variantIds,
        price: Number(gift.price) || 0,
      });
    }
  }

  // Product gifts never combine with campaign checkout — a campaign
  // quote gets only the campaign's own gift.
  const sourceIds = campaignId
    ? []
    : [...new Set(productSourceIds || [])].slice(0, 20);
  if (sourceIds.length > 0) {
    const products = (await ProductModel.find({
      _id: { $in: sourceIds },
    })
      .select("gift_product")
      .lean()) as any[];
    for (const product of products) {
      const gift = product.gift_product;
      const variantIds = Array.isArray(gift?.variant_ids)
        ? gift.variant_ids.map((id: any) => String(id))
        : [];
      if (variantIds.length === 0) continue;
      overrides.push({
        variant_ids: variantIds,
        price: Number(gift.price) || 0,
      });
    }
  }

  return overrides;
}

export async function POST(request: Request) {
  try {
    const input = quoteSchema.parse(await request.json());
    await connectToDatabase();
    const giftOverrides = await resolveGiftOverrides(
      input.campaign_id,
      input.gift_source_product_ids,
    );
    const quote = await calculateFreeDeliveryQuote(
      input.items,
      input.delivery_location,
      input.discounted_subtotal,
      giftOverrides.length > 0 ? giftOverrides : undefined,
    );
    return NextResponse.json({ success: true, data: quote });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to calculate checkout quote";
    return NextResponse.json(
      { success: false, error: { message } },
      { status: 400 },
    );
  }
}
