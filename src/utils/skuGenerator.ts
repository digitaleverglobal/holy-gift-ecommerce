import { ensureModelsRegistered } from "@/database/models";

/**
 * Generate a base SKU from product title
 * @param title Product title
 * @returns Base SKU string
 */
export function generateBaseSKU(title: string): string {
  // Remove special characters and convert to uppercase
  const cleanTitle = title
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .replace(/\s+/g, "")
    .toUpperCase();

  // Take first 8 characters or full title if shorter
  const baseSKU = cleanTitle.substring(0, 8);

  // Add timestamp to ensure uniqueness
  const timestamp = Date.now().toString().slice(-4);

  return `${baseSKU}${timestamp}`;
}

/**
 * Generate a unique SKU for a product
 * @param title Product title
 * @returns Unique SKU string
 */
export async function generateUniqueProductSKU(title: string): Promise<string> {
  const { ProductModel } = ensureModelsRegistered();
  
  let baseSKU = generateBaseSKU(title);
  let counter = 1;
  let finalSKU = baseSKU;

  // Check if SKU exists and generate a unique one
  while (await ProductModel.findOne({ SKU: finalSKU })) {
    finalSKU = `${baseSKU}${counter.toString().padStart(2, "0")}`;
    counter++;

    // Prevent infinite loop
    if (counter > 999) {
      throw new Error("Unable to generate unique SKU after 999 attempts");
    }
  }

  return finalSKU;
}

/**
 * Generate a unique SKU for a product variant
 * @param productSKU Base product SKU
 * @param attributes Array of attribute values (e.g., ["BLACK", "256"])
 * @returns Unique variant SKU string
 */
export async function generateUniqueVariantSKU(
  productSKU: string,
  attributes: string[] = []
): Promise<string> {
  const { ProductVariantModel } = ensureModelsRegistered();
  
  // Create variant SKU with attributes
  const attributeSuffix =
    attributes.length > 0 ? `-${attributes.join("-")}` : "";
  let baseVariantSKU = `${productSKU}${attributeSuffix}`;
  let counter = 1;
  let finalSKU = baseVariantSKU;

  // Check if SKU exists and generate a unique one
  while (await ProductVariantModel.findOne({ SKU: finalSKU })) {
    finalSKU = `${baseVariantSKU}-${counter.toString().padStart(2, "0")}`;
    counter++;

    // Prevent infinite loop
    if (counter > 999) {
      throw new Error(
        "Unable to generate unique variant SKU after 999 attempts"
      );
    }
  }

  return finalSKU;
}

/**
 * Generate a base variant SKU (for the initial base variant)
 * @param productSKU Base product SKU
 * @returns Base variant SKU string
 */
export async function generateBaseVariantSKU(
  productSKU: string
): Promise<string> {
  return generateUniqueVariantSKU(productSKU, ["BASE"]);
}

/**
 * Generate a variant SKU with color and size attributes
 * @param productSKU Base product SKU
 * @param color Color attribute (e.g., "BLACK", "GREY")
 * @param size Size attribute (e.g., "256", "512")
 * @returns Variant SKU string
 */
export async function generateColorSizeVariantSKU(
  productSKU: string,
  color: string,
  size: string
): Promise<string> {
  return generateUniqueVariantSKU(productSKU, [
    color.toUpperCase(),
    size.toUpperCase(),
  ]);
}

/**
 * Generate a variant SKU with single attribute
 * @param productSKU Base product SKU
 * @param attribute Single attribute value (e.g., "BLACK", "256")
 * @returns Variant SKU string
 */
export async function generateSingleAttributeVariantSKU(
  productSKU: string,
  attribute: string
): Promise<string> {
  return generateUniqueVariantSKU(productSKU, [attribute.toUpperCase()]);
}

/**
 * Generate a variant SKU based on attribute items
 * @param productSKU Base product SKU
 * @param attributeItems Array of attribute item values (e.g., ["BLACK", "256"])
 * @returns Variant SKU string
 */
export async function generateVariantSKUFromAttributeItems(
  productSKU: string,
  attributeItems: string[]
): Promise<string> {
  // Convert attribute items to uppercase and join with hyphens
  const attributeSuffix = attributeItems
    .map(item => item.toUpperCase())
    .join("-");
  
  return generateUniqueVariantSKU(productSKU, attributeItems);
}
