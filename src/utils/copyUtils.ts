import { toast } from "sonner";

/**
 * Copy text to clipboard with multiple fallback methods
 * @param text - The text to copy to clipboard
 * @returns Promise<boolean> - Returns true if successful, false otherwise
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    // Method 1: Modern Clipboard API (preferred)
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    // Method 2: Legacy execCommand fallback
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    textArea.style.opacity = "0";
    textArea.style.pointerEvents = "none";

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const result = document.execCommand("copy");
    document.body.removeChild(textArea);

    if (result) {
      return true;
    }

    // Method 3: Final fallback with selection range
    const fallbackTextArea = document.createElement("textarea");
    fallbackTextArea.value = text;
    fallbackTextArea.style.position = "absolute";
    fallbackTextArea.style.left = "-9999px";
    fallbackTextArea.style.top = "-9999px";

    document.body.appendChild(fallbackTextArea);

    if (fallbackTextArea.select) {
      fallbackTextArea.select();
      fallbackTextArea.setSelectionRange(0, 99999); // For mobile devices
    }

    const fallbackResult = document.execCommand("copy");
    document.body.removeChild(fallbackTextArea);

    return fallbackResult;
  } catch (error) {
    console.error("Failed to copy text to clipboard:", error);
    return false;
  }
};

/**
 * Copy text to clipboard with toast notification
 * @param text - The text to copy
 * @param successMessage - Custom success message (optional)
 * @param errorMessage - Custom error message (optional)
 * @returns Promise<boolean> - Returns true if successful
 */
export const copyWithToast = async (
  text: string,
  successMessage: string = "Copied to clipboard!",
  errorMessage: string = "Failed to copy to clipboard"
): Promise<boolean> => {
  const success = await copyToClipboard(text);

  if (success) {
    toast.success(successMessage);
  } else {
    toast.error(errorMessage);
  }

  return success;
};

/**
 * Copy formatted data to clipboard (for complex objects)
 * @param data - The data to format and copy
 * @param formatter - Optional custom formatter function
 * @returns Promise<boolean>
 */
export const copyFormattedData = async (
  data: any,
  formatter?: (data: any) => string
): Promise<boolean> => {
  let textToCopy: string;

  if (formatter) {
    textToCopy = formatter(data);
  } else if (typeof data === "string") {
    textToCopy = data;
  } else if (typeof data === "object") {
    textToCopy = JSON.stringify(data, null, 2);
  } else {
    textToCopy = String(data);
  }

  return await copyWithToast(textToCopy);
};

/**
 * Copy table row data in a formatted way
 * @param rowData - Object containing row data
 * @param fields - Array of field keys to include in copy
 * @param separator - Separator between fields (default: "\n")
 * @returns Promise<boolean>
 */
export const copyTableRowData = async (
  rowData: Record<string, any>,
  fields: string[],
  separator: string = "\n"
): Promise<boolean> => {
  const formattedData = fields
    .map((field) => {
      const value = rowData[field];
      if (value === null || value === undefined) return "";
      if (typeof value === "object") return JSON.stringify(value);
      return String(value);
    })
    .filter(Boolean)
    .join(separator);

  return await copyWithToast(formattedData);
};

/**
 * Copy order information formatted for courier/customer sharing
 * @param orderData - Order object
 * @returns Promise<boolean>
 */
export const copyOrderSummary = async (orderData: {
  customer?: { name?: string; phone?: string };
  shippingAddress?: string;
  products?: Array<{
    name: string;
    variant?: string;
    quantity: number;
    unitPrice: number;
  }>;
  orderSummary?: {
    shippingCharge?: number;
    grandTotal?: number;
    paidAmount?: number;
    dueAmount?: number;
  };
  invoiceId?: string;
}): Promise<boolean> => {
  const summary = `
${orderData.customer?.name || ""} 
${orderData.shippingAddress || ""} 
${orderData.customer?.phone || ""} 
-------------------------------------
${
  orderData.products
    ?.map((item) => {
      return `${item.name}${item.variant ? ` - ${item.variant}` : ""} - Qty: ${
        item.quantity
      } - Price: ${item.unitPrice}`;
    })
    .join("\n") || ""
}
-------------------------------------
Shipping: ${orderData.orderSummary?.shippingCharge ?? "N/A"}
Total: ${orderData.orderSummary?.grandTotal ?? "N/A"}
Paid: ${orderData.orderSummary?.paidAmount ?? "N/A"}
Due: ${orderData.orderSummary?.dueAmount ?? "N/A"}
${orderData.invoiceId ? `Invoice: ${orderData.invoiceId}` : ""}
`.trim();

  return await copyWithToast(summary, "Order summary copied!");
};

/**
 * Copy customer contact information
 * @param customer - Customer object
 * @returns Promise<boolean>
 */
export const copyCustomerInfo = async (customer: {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
}): Promise<boolean> => {
  const contactInfo = [
    customer.name,
    customer.phone,
    customer.email,
    customer.address,
  ]
    .filter(Boolean)
    .join("\n");

  return await copyWithToast(contactInfo, "Customer info copied!");
};

/**
 * Generic copy handler with visual feedback state management
 * Useful for components that need to show temporary "copied" state
 * @param text - Text to copy
 * @param itemId - Unique identifier for the copied item
 * @param setCopiedItems - State setter function for tracking copied items
 * @param resetDelay - Delay before resetting copied state (default: 2000ms)
 * @returns Promise<boolean>
 */
export const copyWithFeedback = async (
  text: string,
  itemId: string,
  setCopiedItems: (updater: (prev: Set<string>) => Set<string>) => void,
  resetDelay: number = 2000
): Promise<boolean> => {
  const success = await copyToClipboard(text);

  if (success) {
    toast.success("Copied to clipboard!");

    // Add to copied items set
    setCopiedItems((prev) => new Set(prev).add(itemId));

    // Reset after delay
    setTimeout(() => {
      setCopiedItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }, resetDelay);
  } else {
    toast.error("Failed to copy to clipboard");
  }

  return success;
};

// Export all utilities as a single object for easy importing
export const CopyUtils = {
  copyToClipboard,
  copyWithToast,
  copyFormattedData,
  copyTableRowData,
  copyOrderSummary,
  copyCustomerInfo,
  copyWithFeedback,
};

// Default export for convenience
export default CopyUtils;
