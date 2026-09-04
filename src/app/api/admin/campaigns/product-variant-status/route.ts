import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  isProductVariantCampaigned,
  isProductCampaigned,
  getCampaignedProductVariants,
  getCampaignedProducts,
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "Safe mode active", []), {
        status: 200,
      });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const variantId = searchParams.get("variantId");
    const productId = searchParams.get("productId");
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
    } else if (action === "check-product" && productId) {
      // Check if a specific product is campaigned
      const isCampaigned = await isProductCampaigned(productId);

      return NextResponse.json(
        sendResponse(true, "Product status retrieved", {
          product_id: productId,
          is_campaigned: isCampaigned,
        }),
        { status: 200 }
      );
    } else {
      // List all campaigned variants and products
      const [campaignedVariants, campaignedProducts] = await Promise.all([
        getCampaignedProductVariants(),
        getCampaignedProducts(),
      ]);

      return NextResponse.json(
        sendResponse(true, "Campaigned products and variants retrieved", {
          campaigned_variants: campaignedVariants,
          campaigned_products: campaignedProducts,
          total_variants: campaignedVariants.length,
          total_products: campaignedProducts.length,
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
