// Updated Invoice utilities with JsBarcode - A4 Version

import { generateStyle1InvoiceHTML } from "../templates/style_1_Template";
import { generateStyle2InvoiceHTML } from "../templates/style_2_Template";
import { generateStyle3InvoiceHTML } from "../templates/style_3_Template";
import { IInvoiceSettings } from "../types/invoice.types";

export interface IPrintInvoiceData {
  orderNumber: string;
  invoiceNumber: string;
  orderDate: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    district?: string;
    thana?: string;
  };
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    total: number;
    attributes?: Array<{
      _id: string;
      attribute_name: string;
      item_name: string;
    }>;
  }>;
  subtotal: number;
  shippingCharge: number;
  discount: number;
  total: number;
  dueAmount: number;
  paymentMethod: string;
  paid: number;
  paymentStatus: string;
  orderNote?: string;
  staffNote?: string;
  courierNote?: string;
  courierName?: string;
  packagingNote?: string;
  // Courier tracking information
  courier?: string;
  courierInvId?: string;
  steadfastConsignmentId?: number;
  steadfastTrackingCode?: string;
  pathaoConsignmentId?: string;
  // Site configuration
  siteConfig?: {
    customer_support_number?: string;
    whatsapp_number?: string;
    office_address?: string;
  };
  // Multi-page support
  isMultiPage?: boolean;
  multiPageOrders?: IPrintInvoiceData[];
}

export const generateTemplateHTML = (
  templateName: string,
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  console.log(templateName);
  // Handle multi-page invoice generation
  if (invoiceData.isMultiPage && invoiceData.multiPageOrders) {
    const multiPageHTML = invoiceData.multiPageOrders
      .map((order, index) => {
        let singleOrderHTML = "";
        switch (templateName.toLowerCase()) {
          case "style_1":
            singleOrderHTML = generateStyle1InvoiceHTML(order, settings);
            break;
          case "style_2":
            singleOrderHTML = generateStyle2InvoiceHTML(order, settings);
            break;
          case "style_3":
            singleOrderHTML = generateStyle3InvoiceHTML(order, settings);
            break;
          default:
            singleOrderHTML = generateStyle1InvoiceHTML(order, settings);
        }

        // Extract body content and add page break CSS for multi-page
        const bodyMatch = singleOrderHTML.match(
          /<body[^>]*>([\s\S]*?)<\/body>/i
        );
        const bodyContent = bodyMatch ? bodyMatch[1] : singleOrderHTML;

        return `
          ${index > 0 ? '<div style="page-break-before: always;"></div>' : ""}
          <div class="invoice-page">
            ${bodyContent}
          </div>
        `;
      })
      .join("");

    // Get the head section from the first template
    const firstOrderHTML = (() => {
      switch (templateName.toLowerCase()) {
        case "style_1":
          return generateStyle1InvoiceHTML(
            invoiceData.multiPageOrders[0],
            settings
          );
        case "style_2":
          return generateStyle2InvoiceHTML(
            invoiceData.multiPageOrders[0],
            settings
          );
        case "style_3":
          return generateStyle3InvoiceHTML(
            invoiceData.multiPageOrders[0],
            settings
          );
        default:
          return generateStyle1InvoiceHTML(
            invoiceData.multiPageOrders[0],
            settings
          );
      }
    })();

    const headMatch = firstOrderHTML.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    const headContent = headMatch ? headMatch[1] : "";

    // Combine head and multi-page body with A4 centering
    return `
      <!DOCTYPE html>
      <html>
        <head>
          ${headContent}
          <style>
            /* Preserve margins for multi-page printing */
            body { 
              margin: 0 auto !important;
              display: block !important;
              max-width: 210mm !important;
            }
            .invoice-page {
              padding: 2mm;
              box-sizing: border-box;
            }
            @media print {
              body { 
                margin: 0 auto !important;
              }
              .invoice-page {
                margin: 0 auto;
                max-width: 210mm;
                padding: 2mm;
                box-sizing: border-box;
              }
              .page-break { 
                page-break-before: always; 
              }
            }
          </style>
        </head>
        <body style="margin: 0 auto; max-width: 210mm;">
          ${multiPageHTML}
        </body>
      </html>
    `;
  }

  // Single page invoice generation (keep existing code)
  switch (templateName.toLowerCase()) {
    case "style_1":
      return generateStyle1InvoiceHTML(invoiceData, settings);
    case "style_2":
      return generateStyle2InvoiceHTML(invoiceData, settings);
    case "style_3":
      return generateStyle3InvoiceHTML(invoiceData, settings);
    default:
      return generateStyle1InvoiceHTML(invoiceData, settings);
  }
};

export const formatCurrency = (amount: number): string => {
  return `৳${amount.toFixed(2)}`;
};
