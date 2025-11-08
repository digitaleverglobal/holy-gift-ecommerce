import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import {
  isProductVariantCampaigned,
  getCampaignedProductVariants,
  getCampaignsForProductVariant,
} from "@/features/admin/campaigns/lib/utils/productVariantQueries";
import { connectToDatabase } from "@/database/db";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const variantId = searchParams.get("variantId");
    const action = searchParams.get("action") || "list";

    if (action === "check" && variantId) {
      // Check if a specific variant is campaigned
      const isCampaigned = await isProductVariantCampaigned(variantId);
      const campaigns = await getCampaignsForProductVariant(variantId);

      return NextResponse.json(
        sendResponse(true, "Product variant status retrieved", {
          variant_id: variantId,
          is_campaigned: isCampaigned,
          campaigns: campaigns,
        }),
        { status: 200 }
      );
    } else {
      // List all campaigned variants
      const campaignedVariants = await getCampaignedProductVariants();

      return NextResponse.json(
        sendResponse(true, "Campaigned product variants retrieved", {
          campaigned_variants: campaignedVariants,
          total: campaignedVariants.length,
        }),
        { status: 200 }
      );
    }
  } catch (error: any) {
    console.error("Product variant status API error:", error);
    return NextResponse.json(
      sendResponse(
        false,
        error.message || "Failed to retrieve product variant status",
        null
      ),
      { status: 500 }
    );
  }
}
