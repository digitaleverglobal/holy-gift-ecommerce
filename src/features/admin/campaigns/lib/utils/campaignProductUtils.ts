import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import mongoose from "mongoose";

/**
 * Update is_campaigned_product field for product variants and their parent products
 * @param variantIds - Array of product variant IDs to mark as campaigned
 */
export async function updateCampaignedProductStatus(
  variantIds: mongoose.Types.ObjectId[] | string[]
): Promise<void> {
  try {
    // Convert string IDs to ObjectIds if needed
    const objectIds = variantIds.map((id) =>
      typeof id === "string" ? new mongoose.Types.ObjectId(id) : id
    );

    // Mark selected variants as campaigned
    if (objectIds.length > 0) {
      await ProductVariantModel.updateMany(
        { _id: { $in: objectIds } },
        { $set: { is_campaigned_product: true } }
      );

      // Get the product IDs from the variants and mark the products as campaigned too
      const variants = await ProductVariantModel.find(
        { _id: { $in: objectIds } },
        { product_id: 1 }
      );

      const productIds = variants.map((variant) => variant.product_id);

      if (productIds.length > 0) {
        await ProductModel.updateMany(
          { _id: { $in: productIds } },
          { $set: { is_campaigned_product: true } }
        );
      }
    }
  } catch (error) {
    console.error("Error updating campaigned product status:", error);
    throw error;
  }
}

/**
 * Remove campaigned status for product variants that are no longer in any active campaign
 * @param variantIds - Array of product variant IDs to check and potentially unmark
 */
export async function removeCampaignedProductStatus(
  variantIds: mongoose.Types.ObjectId[] | string[]
): Promise<void> {
  try {
    // Convert string IDs to ObjectIds if needed
    const objectIds = variantIds.map((id) =>
      typeof id === "string" ? new mongoose.Types.ObjectId(id) : id
    );

    if (objectIds.length === 0) return;

    // Check which variants are still in active campaigns
    const activeCampaigns = await CampaignModel.find({
      status: { $in: ["active"] },
      product_variants: { $in: objectIds },
    }).select("product_variants");

    // Get all variant IDs that are still in active campaigns
    const stillCampaignedIds = new Set<string>();
    activeCampaigns.forEach((campaign: any) => {
      campaign.product_variants.forEach(
        (variantId: mongoose.Types.ObjectId) => {
          stillCampaignedIds.add(variantId.toString());
        }
      );
    });

    // Find variants that are no longer in any active campaign
    const variantsToUnmark = objectIds.filter(
      (id: mongoose.Types.ObjectId) => !stillCampaignedIds.has(id.toString())
    );

    // Unmark variants that are no longer campaigned
    if (variantsToUnmark.length > 0) {
      await ProductVariantModel.updateMany(
        { _id: { $in: variantsToUnmark } },
        { $set: { is_campaigned_product: false } }
      );

      // Also check and update the parent products
      const variants = await ProductVariantModel.find(
        { _id: { $in: variantsToUnmark } },
        { product_id: 1 }
      );

      const productIds = variants.map((variant) => variant.product_id);

      // For each product, check if it has any other variants that are still campaigned
      for (const productId of productIds) {
        const hasOtherCampaignedVariants =
          await ProductVariantModel.countDocuments({
            product_id: productId,
            is_campaigned_product: true,
          });

        // If no variants of this product are campaigned anymore, unmark the product
        if (hasOtherCampaignedVariants === 0) {
          await ProductModel.updateOne(
            { _id: productId },
            { $set: { is_campaigned_product: false } }
          );
        }
      }
    }
  } catch (error) {
    console.error("Error removing campaigned product status:", error);
    throw error;
  }
}

/**
 * Sync all product variants' campaigned status based on active campaigns
 * This function can be used for cleanup or migration purposes
 */
export async function syncAllCampaignedProductStatus(): Promise<void> {
  try {
    // Get all active campaigns
    const activeCampaigns = await CampaignModel.find({
      status: "active",
    }).select("product_variants");

    // Collect all variant IDs from active campaigns
    const campaignedVariantIds = new Set<string>();
    activeCampaigns.forEach((campaign: any) => {
      campaign.product_variants.forEach(
        (variantId: mongoose.Types.ObjectId) => {
          campaignedVariantIds.add(variantId.toString());
        }
      );
    });

    // Reset all variants and products to false first
    await ProductVariantModel.updateMany(
      {},
      { $set: { is_campaigned_product: false } }
    );
    await ProductModel.updateMany(
      {},
      { $set: { is_campaigned_product: false } }
    );

    // Then mark the active campaigned variants as true
    if (campaignedVariantIds.size > 0) {
      const variantObjectIds = Array.from(campaignedVariantIds).map(
        (id: string) => new mongoose.Types.ObjectId(id)
      );

      await ProductVariantModel.updateMany(
        { _id: { $in: variantObjectIds } },
        { $set: { is_campaigned_product: true } }
      );

      // Get the product IDs from campaigned variants and mark products as campaigned
      const campaignedVariants = await ProductVariantModel.find(
        { _id: { $in: variantObjectIds } },
        { product_id: 1 }
      );

      const productIds = [
        ...new Set(
          campaignedVariants.map((variant) => variant.product_id.toString())
        ),
      ];

      if (productIds.length > 0) {
        const productObjectIds = productIds.map(
          (id) => new mongoose.Types.ObjectId(id)
        );
        await ProductModel.updateMany(
          { _id: { $in: productObjectIds } },
          { $set: { is_campaigned_product: true } }
        );
      }
    }
  } catch (error) {
    console.error("Error syncing campaigned product status:", error);
    throw error;
  }
}
