export interface IPriceRange {
  minPrice: number;
  maxPrice: number;
}

export interface IVariantWithPrice {
  special_price?: number | null;
  regular_price: number;
}

/**
 * Calculates the minimum and maximum price range from product variants
 * @param variants - Array of product variants with pricing information
 * @returns Price range object with minPrice and maxPrice, or null if no variants
 */
export const calculatePriceRange = <T extends IVariantWithPrice>(
  variants: T[]
): IPriceRange | null => {
  if (variants.length === 0) return null;

  const prices = variants.map((v) => v.special_price || v.regular_price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  return { minPrice, maxPrice };
};
