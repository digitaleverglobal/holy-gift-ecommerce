import {
  getProductVariants,
  getVariantAttributes,
  getProductCombos,
} from "../lib/api/productService";
import { ProductVariant, VariantAttributeData } from "../types/products.types";

interface VariantWithAttributes extends ProductVariant {
  attributes?: VariantAttributeData[];
}

interface ComboProduct {
  _id: string;
  combo_product_id: string;
  product_id: {
    _id: string;
    title: string;
    SKU: string;
    regular_price: number;
    special_price?: number;
  };
  created_at: string;
  updated_at: string;
}

export async function getProductModalData(productId: string, isCombo: boolean) {
  try {
    // Fetch variants data
    const variantsResponse = await getProductVariants(productId);
    console.log("Variants response:", variantsResponse);
    const variantsData = variantsResponse.data.variants || [];
    console.log("Variants data:", variantsData);

    // Fetch attributes for each variant
    const variantsWithAttributes: VariantWithAttributes[] = await Promise.all(
      variantsData.map(async (variant) => {
        try {
          if (variant.variant_type === "variant") {
            const attributesResponse = await getVariantAttributes(variant._id);
            return {
              ...variant,
              attributes: attributesResponse.data.attributes || [],
            };
          }
          return { ...variant, attributes: [] };
        } catch (error) {
          console.error(
            `Error fetching attributes for variant ${variant._id}:`,
            error
          );
          return { ...variant, attributes: [] };
        }
      })
    );

    console.log("Variants with attributes:", variantsWithAttributes);

    // Fetch combo data if needed
    let comboProducts: ComboProduct[] = [];
    let comboError: string | null = null;

    if (isCombo) {
      try {
        const comboResponse = await getProductCombos(productId);
        comboProducts = comboResponse.data.combo_items || [];
      } catch (error) {
        console.error("Error fetching combo products:", error);
        comboError = "Failed to load combo products";
      }
    }

    return {
      variants: variantsWithAttributes,
      variantsError: null,
      comboProducts,
      comboError,
    };
  } catch (error) {
    console.error("Error fetching product modal data:", error);
    return {
      variants: [],
      variantsError: "Failed to load product variants",
      comboProducts: [],
      comboError: isCombo ? "Failed to load combo products" : null,
    };
  }
}

export type { VariantWithAttributes, ComboProduct };
