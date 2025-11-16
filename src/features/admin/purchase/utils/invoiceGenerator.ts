/**
 * Generate the next invoice number in format CH001, CH002, etc.
 * @param lastInvoiceNo - The last invoice number used
 * @returns Next invoice number in sequence
 */
export const generateNextInvoiceNo = (lastInvoiceNo?: string): string => {
  if (!lastInvoiceNo) {
    return "CH001";
  }

  // Extract numeric part from format like "CH001"
  const match = lastInvoiceNo.match(/^CH(\d+)$/);
  if (!match) {
    // If format doesn't match, start from CH001
    return "CH001";
  }

  const lastNumber = parseInt(match[1], 10);
  const nextNumber = lastNumber + 1;

  // Pad with zeros to maintain 3-digit format
  return `CH${nextNumber.toString().padStart(3, "0")}`;
};

/**
 * Validate invoice number format
 * @param invoiceNo - Invoice number to validate
 * @returns true if valid format
 */
export const isValidInvoiceFormat = (invoiceNo: string): boolean => {
  // Allow any non-empty string, but suggest CH### format
  return invoiceNo.trim().length > 0;
};

/**
 * Get the default invoice number for new purchases
 * @returns Default invoice number
 */
export const getDefaultInvoiceNo = (): string => {
  return "CH001";
};
