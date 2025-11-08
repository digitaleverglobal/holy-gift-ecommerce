import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import mongoose from "mongoose";

/**
 * Check if a product variant is currently in an active campaign
 * @param variantId - Product variant ID to check
 * @returns boolean indicating if the variant is campaigned
 */
export async function isProductVariantCampaigned(
  variantId: string | mongoose.Types.ObjectId
): Promise<boolean> {
  try {
    const objectId =
      typeof variantId === "string"
        ? new mongoose.Types.ObjectId(variantId)
        : variantId;

    const variant = await ProductVariantModel.findById(objectId).select(
      "is_campaigned_product"
    );
    return variant?.is_campaigned_product || false;
  } catch (error) {
    console.error("Error checking if product variant is campaigned:", error);
    return false;
  }
}

/**
 * Check if a product is currently campaigned
 * @param productId - Product ID to check
 * @returns boolean indicating if the product is campaigned
 */
export async function isProductCampaigned(
  productId: string | mongoose.Types.ObjectId
): Promise<boolean> {
  try {
    const objectId =
      typeof productId === "string"
        ? new mongoose.Types.ObjectId(productId)
        : productId;

    const product = await ProductModel.findById(objectId).select(
      "is_campaigned_product"
    );
    return product?.is_campaigned_product || false;
  } catch (error) {
    console.error("Error checking if product is campaigned:", error);
    return false;
  }
}

/**
 * Get all campaigned products
 * @returns Array of campaigned products
 */
export async function getCampaignedProducts() {
  try {
    return await ProductModel.find({
      is_campaigned_product: true,
    }).select("title images category_id brand status");
  } catch (error) {
    console.error("Error getting campaigned products:", error);
    return [];
  }
}

/**
 * Get all campaigned product variants
 * @returns Array of campaigned product variants
 */
export async function getCampaignedProductVariants() {
  try {
    return await ProductVariantModel.find({
      is_campaigned_product: true,
    }).populate({
      path: "product_id",
      select: "title images category_id",
    });
  } catch (error) {
    console.error("Error getting campaigned product variants:", error);
    return [];
  }
}

/**
 * Get campaigns containing a specific product variant
 * @param variantId - Product variant ID
 * @returns Array of campaigns containing the variant
 */
export async function getCampaignsForProductVariant(
  variantId: string | mongoose.Types.ObjectId
) {
  try {
    const objectId =
      typeof variantId === "string"
        ? new mongoose.Types.ObjectId(variantId)
        : variantId;

    return await CampaignModel.find({
      product_variants: objectId,
      status: { $in: ["active", "inactive"] },
    }).select("titles status ending_date created_at");
  } catch (error) {
    console.error("Error getting campaigns for product variant:", error);
    return [];
  }
}
