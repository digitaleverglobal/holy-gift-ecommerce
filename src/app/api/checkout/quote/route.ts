import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { calculateFreeDeliveryQuote } from "@/lib/delivery/freeDelivery";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";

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
  // Campaign checkout — resolves the gift product's special price
  campaign_id: z.string().optional(),
});

/** Loads the active campaign's gift override, if any. */
async function resolveGiftOverride(campaignId?: string) {
  if (!campaignId) return undefined;
  const campaign = (await CampaignModel.findById(campaignId)
    .select("gift_product status ending_date")
    .lean()) as any;
  if (!campaign) return undefined;
  const gift = campaign.gift_product;
  const variantIds: string[] = Array.isArray(gift?.variant_ids)
    ? gift.variant_ids.map((id: any) => String(id))
    : gift?.variant_id
      ? [String(gift.variant_id)]
      : [];
  if (variantIds.length === 0) return undefined;
  if (campaign.status !== "active") return undefined;
  if (campaign.ending_date && new Date(campaign.ending_date) < new Date()) {
    return undefined;
  }
  return {
    variant_ids: variantIds,
    price: Number(gift.price) || 0,
  };
}

export async function POST(request: Request) {
  try {
    const input = quoteSchema.parse(await request.json());
    await connectToDatabase();
    const giftOverride = await resolveGiftOverride(input.campaign_id);
    const quote = await calculateFreeDeliveryQuote(
      input.items,
      input.delivery_location,
      input.discounted_subtotal,
      giftOverride,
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
