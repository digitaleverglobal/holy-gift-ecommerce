/**
 * Format amount with Bangladeshi Taka symbol
 * @param amount - Amount to format
 * @param options - Formatting options
 * @returns Formatted currency string (৳1,234.56)
 */
export const formatCurrency = (
  amount: number | string,
  options?: {
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    showSymbol?: boolean;
  }
): string => {
  const {
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
    showSymbol = true,
  } = options || {};

  const numAmount =
    typeof amount === "string" ? parseFloat(amount) || 0 : amount || 0;

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(numAmount);

  return showSymbol ? `৳${formatted}` : formatted;
};

/**
 * Format amount for display in tables and cards
 * @param amount - Amount to format
 * @returns Formatted currency string (৳1,234)
 */
export const formatCurrencyCompact = (amount: number | string): string => {
  return formatCurrency(amount, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

/**
 * Format amount for input fields (no symbol, proper decimal)
 * @param amount - Amount to format
 * @returns Formatted number string (1234.56)
 */
export const formatCurrencyInput = (amount: number | string): string => {
  return formatCurrency(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    showSymbol: false,
  });
};
