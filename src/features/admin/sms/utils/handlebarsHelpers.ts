/**
 * Handlebars Helpers for SMS Templates
 *
 * This file contains all custom Handlebars helpers used in SMS templates.
 * These helpers provide formatting and data manipulation capabilities for SMS content.
 */

import * as Handlebars from "handlebars";

/**
 * Register all SMS-specific Handlebars helpers
 */
export function registerSMSHandlebarsHelpers(): void {
  // Helper for formatting currency
  Handlebars.registerHelper("currency", function (amount: number | string) {
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    return new Handlebars.SafeString(
      `৳${num.toLocaleString("en-BD", { minimumFractionDigits: 2 })}`
    );
  });

  // Helper for formatting dates
  Handlebars.registerHelper(
    "formatDate",
    function (date: string | Date, format?: string) {
      const dateObj = typeof date === "string" ? new Date(date) : date;
      const options: Intl.DateTimeFormatOptions = {};

      switch (format) {
        case "short":
          options.dateStyle = "short";
          break;
        case "medium":
          options.dateStyle = "medium";
          break;
        case "long":
          options.dateStyle = "long";
          break;
        case "time":
          options.timeStyle = "short";
          break;
        default:
          options.dateStyle = "medium";
          options.timeStyle = "short";
      }

      return new Handlebars.SafeString(
        dateObj.toLocaleString("en-US", options)
      );
    }
  );

  // Helper for capitalizing text
  Handlebars.registerHelper("capitalize", function (text: string) {
    if (!text) return "";
    return new Handlebars.SafeString(
      text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
    );
  });

  // Helper for uppercase text
  Handlebars.registerHelper("upper", function (text: string) {
    return new Handlebars.SafeString((text || "").toUpperCase());
  });

  // Helper for lowercase text
  Handlebars.registerHelper("lower", function (text: string) {
    return new Handlebars.SafeString((text || "").toLowerCase());
  });

  // Helper for phone number formatting
  Handlebars.registerHelper("formatPhone", function (phone: string) {
    if (!phone) return "";
    const formatted = phone.replace(/\D/g, "");
    if (formatted.startsWith("880")) {
      return new Handlebars.SafeString(
        `+${formatted.slice(0, 3)} ${formatted.slice(3, 5)} ${formatted.slice(
          5
        )}`
      );
    } else if (formatted.startsWith("88")) {
      return new Handlebars.SafeString(
        `+${formatted.slice(0, 2)} ${formatted.slice(2, 4)} ${formatted.slice(
          4
        )}`
      );
    }
    return new Handlebars.SafeString(phone);
  });

  // Helper for conditional text
  Handlebars.registerHelper(
    "ifEquals",
    function (arg1: any, arg2: any, options: any) {
      return arg1 == arg2
        ? options.fn(options.data?.root || {})
        : options.inverse(options.data?.root || {});
    }
  );

  // Helper for order status formatting
  Handlebars.registerHelper("orderStatus", function (status: string) {
    const statusMap: Record<string, string> = {
      pending: "Pending Confirmation",
      confirmed: "Order Confirmed",
      processing: "Being Processed",
      shipped: "On the Way",
      delivered: "Delivered Successfully",
      cancelled: "Order Cancelled",
      refunded: "Refund Processed",
    };
    return new Handlebars.SafeString(statusMap[status] || status);
  });

  // Helper for truncating text
  Handlebars.registerHelper(
    "truncate",
    function (text: string, length: number) {
      if (!text) return "";
      return new Handlebars.SafeString(
        text.length > length ? text.substring(0, length) + "..." : text
      );
    }
  );

  // Helper for formatting order items list
  Handlebars.registerHelper("formatOrderItems", function (items: any[]) {
    if (!items || !Array.isArray(items)) return "";

    const formattedItems = items
      .map((item, index) => {
        const name = item.name || item.product_name || "Item";
        const quantity = item.quantity || item.qty || 1;
        const price = item.price || item.amount || 0;

        return `${index + 1}. ${name} x${quantity} = ৳${price}`;
      })
      .join("\n");

    return new Handlebars.SafeString(formattedItems);
  });

  // Helper for formatting invoice due amount
  Handlebars.registerHelper(
    "formatInvoiceDue",
    function (due: number | string) {
      const amount = typeof due === "string" ? parseFloat(due) : due;
      if (isNaN(amount) || amount <= 0) return "Fully Paid";
      return new Handlebars.SafeString(
        `৳${amount.toLocaleString("en-BD", { minimumFractionDigits: 2 })}`
      );
    }
  );

  // Helper for formatting courier tracking link
  Handlebars.registerHelper(
    "formatTrackingLink",
    function (trackingUrl: string, trackingNumber?: string) {
      if (!trackingUrl) return trackingNumber || "Not Available";

      if (trackingNumber) {
        return new Handlebars.SafeString(
          `Track: ${trackingUrl}${trackingNumber}`
        );
      }

      return new Handlebars.SafeString(trackingUrl);
    }
  );
}

/**
 * Get list of available template variables for documentation
 */
export function getAvailableTemplateVariables(): Record<string, string> {
  return {
    // Customer Information
    customer_name: "Customer's full name",
    email: "Customer's email address",

    // Invoice/Order Information
    invoice_id: "Unique invoice identifier",
    reference_no: "Order reference number",
    invoice_due: "Outstanding amount due on invoice",
    invoice_paid: "Amount already paid on invoice",

    // Courier Information
    courier_invoice: "Courier service invoice number",
    courier_tracking: "Courier tracking link/URL",
    courier_name: "Name of courier service provider",

    // Order Information
    order_items: "List of ordered products/items",

    // Business Information
    support_number: "Company support phone number",
    business_name: "Your business/company name",

    // System Variables
    date: "Current date",
    date_and_time: "Current date and time",
    current_date: "Current date (formatted)",
    current_time: "Current time (formatted)",
    year: "Current year",
    month: "Current month",
    day: "Current day",
  };
}

/**
 * Get available Handlebars helpers for documentation
 */
export function getAvailableHelpers(): Record<string, string> {
  return {
    currency: "Format number as currency (৳1,234.56)",
    formatDate: "Format date with options (short, medium, long, time)",
    capitalize: "Capitalize first letter of text",
    upper: "Convert text to uppercase",
    lower: "Convert text to lowercase",
    formatPhone: "Format phone number for display (+880 17 12345678)",
    ifEquals:
      "Conditional helper ({{#ifEquals value1 value2}}...{{/ifEquals}})",
    orderStatus: "Format order status for display",
    truncate: "Truncate text to specified length",
    formatOrderItems: "Format array of order items as a list",
    formatInvoiceDue: "Format invoice due amount or show 'Fully Paid'",
    formatTrackingLink: "Format courier tracking link with number",
  };
}
