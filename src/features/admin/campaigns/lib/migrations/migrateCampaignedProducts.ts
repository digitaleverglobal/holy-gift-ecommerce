/**
 * Migration script to add is_campaigned_product field to existing product variants
 * and sync their status based on active campaigns
 */

import { connectToDatabase } from "@/database/db";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { syncAllCampaignedProductStatus } from "@/features/admin/campaigns/lib/utils/campaignProductUtils";

export async function migrateCampaignedProductStatus(): Promise<void> {
  try {
    console.log(
      "Starting migration: Adding is_campaigned_product field to product variants..."
    );

    await connectToDatabase();

    // Add the field to existing documents that don't have it
    const result = await ProductVariantModel.updateMany(
      { is_campaigned_product: { $exists: false } },
      { $set: { is_campaigned_product: false } }
    );

    console.log(
      `Updated ${result.modifiedCount} product variants with is_campaigned_product field`
    );

    // Sync all campaigned product statuses based on active campaigns
    console.log(
      "Syncing campaigned product statuses based on active campaigns..."
    );
    await syncAllCampaignedProductStatus();

    console.log("Migration completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

// Run migration if this file is executed directly
if (typeof require !== "undefined" && require.main === module) {
  migrateCampaignedProductStatus()
    .then(() => {
      console.log("Migration script completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration script failed:", error);
      process.exit(1);
    });
}
