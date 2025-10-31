/**
 * Formats a price value to Bangladesh Taka (BDT) currency format
 * @param price - The price value to format
 * @returns Formatted price string with BDT currency symbol
 */
export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
  }).format(price);
};
