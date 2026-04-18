/**
 * Test script to verify campaign product utilities
 * Run with: npx tsx src/features/admin/campaigns/lib/utils/testCampaignUtils.ts
 */

import { connectToDatabase } from "@/database/db";
import {
  updateCampaignedProductStatus,
  removeCampaignedProductStatus,
  syncAllCampaignedProductStatus,
} from "./campaignProductUtils";
import {
  isProductVariantCampaigned,
  isProductCampaigned,
  getCampaignedProductVariants,
  getCampaignedProducts,
  getCampaignsForProductVariant,
} from "./productVariantQueries";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";

async function testCampaignUtils() {
  try {
    console.log("Connecting to database...");
    await connectToDatabase();

    console.log("Testing campaign product utilities...");

    // Get a sample product variant
    const sampleVariant = await ProductVariantModel.findOne();
    if (!sampleVariant) {
      console.log("No product variants found for testing");
      return;
    }

    console.log(
      `Testing with product variant: ${sampleVariant.SKU} (${sampleVariant._id})`
    );

    // Test marking as campaigned
    console.log("1. Testing updateCampaignedProductStatus...");
    await updateCampaignedProductStatus([sampleVariant._id]);

    const isMarked = await isProductVariantCampaigned(sampleVariant._id);
    console.log(`   Is marked as campaigned: ${isMarked}`);

    // Test getting campaigned products and variants
    console.log(
      "2. Testing getCampaignedProductVariants and getCampaignedProducts..."
    );
    const [campaignedVariants, campaignedProducts] = await Promise.all([
      getCampaignedProductVariants(),
      getCampaignedProducts(),
    ]);
    console.log(
      `   Found ${campaignedVariants.length} campaigned product variants`
    );
    console.log(`   Found ${campaignedProducts.length} campaigned products`);

    // Test removing campaigned status
    console.log("3. Testing removeCampaignedProductStatus...");
    await removeCampaignedProductStatus([sampleVariant._id]);

    const isStillMarked = await isProductVariantCampaigned(sampleVariant._id);
    console.log(`   Is still marked as campaigned: ${isStillMarked}`);

    // Test sync function
    console.log("4. Testing syncAllCampaignedProductStatus...");
    await syncAllCampaignedProductStatus();
    console.log("   Sync completed");

    // Get campaign stats
    const totalCampaigns = await CampaignModel.countDocuments();
    const activeCampaigns = await CampaignModel.countDocuments({
      status: "active",
    });
    const totalVariants = await ProductVariantModel.countDocuments();
    const campaignedVariantsCount = await ProductVariantModel.countDocuments({
      is_campaigned_product: true,
    });
    const totalProducts = await ProductModel.countDocuments();
    const campaignedProductsCount = await ProductModel.countDocuments({
      is_campaigned_product: true,
    });

    console.log("\n--- Statistics ---");
    console.log(`Total campaigns: ${totalCampaigns}`);
    console.log(`Active campaigns: ${activeCampaigns}`);
    console.log(`Total products: ${totalProducts}`);
    console.log(`Campaigned products: ${campaignedProductsCount}`);
    console.log(`Total product variants: ${totalVariants}`);
    console.log(`Campaigned product variants: ${campaignedVariantsCount}`);

    console.log("\nAll tests completed successfully!");
  } catch (error) {
    console.error("Test failed:", error);
    throw error;
  }
}

// Run test if this file is executed directly
if (typeof require !== "undefined" && require.main === module) {
  testCampaignUtils()
    .then(() => {
      console.log("Test script completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Test script failed:", error);
      process.exit(1);
    });
}

export { testCampaignUtils };
