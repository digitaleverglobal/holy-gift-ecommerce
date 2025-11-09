/**
 * Migration script to add is_campaigned_product field to existing product variants
 * and sync their status based on active campaigns
 */

import { connectToDatabase } from "@/database/db";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { syncAllCampaignedProductStatus } from "@/features/admin/campaigns/lib/utils/campaignProductUtils";

export async function migrateCampaignedProductStatus(): Promise<void> {
  try {
    console.log(
      "Starting migration: Adding is_campaigned_product field to products and product variants..."
    );

    await connectToDatabase();

    // Add the field to existing product variants that don't have it
    const variantResult = await ProductVariantModel.updateMany(
      { is_campaigned_product: { $exists: false } },
      { $set: { is_campaigned_product: false } }
    );

    console.log(
      `Updated ${variantResult.modifiedCount} product variants with is_campaigned_product field`
    );

    // Add the field to existing products that don't have it
    const productResult = await ProductModel.updateMany(
      { is_campaigned_product: { $exists: false } },
      { $set: { is_campaigned_product: false } }
    );

    console.log(
      `Updated ${productResult.modifiedCount} products with is_campaigned_product field`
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
