import { ensureModelsRegistered } from "@/database/models";

export async function generateUniqueSKU(variant_type: string): Promise<string> {
  const { ProductModel, ProductVariantModel } = ensureModelsRegistered();

  let finalSKU: string;
  let attempts = 0;
  const maxAttempts = 1000;

  while (attempts < maxAttempts) {
    // Generate 5-digit random number (10000-99999)
    const randomNumber = Math.floor(Math.random() * 90000) + 10000;
    finalSKU =
      variant_type === "base"
        ? `SKU-Base-${randomNumber}`
        : `SKU-${randomNumber}`;

    // Check if SKU exists in both products and variants
    const [existingProduct, existingVariant] = await Promise.all([
      ProductModel.findOne({ SKU: finalSKU }),
      ProductVariantModel.findOne({ SKU: finalSKU }),
    ]);

    // If SKU is unique in both collections, return it
    if (!existingProduct && !existingVariant) {
      return finalSKU;
    }

    attempts++;
  }

  // If we reach here, we couldn't generate a unique SKU
  throw new Error(
    `Unable to generate unique SKU after ${maxAttempts} attempts`
  );
}
