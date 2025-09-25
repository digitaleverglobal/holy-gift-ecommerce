// Updated Invoice utilities with JsBarcode

import { generateDefaultInvoiceHTML } from "../templates/defaultTemplate";
import { IInvoiceSettings } from "../types/invoice.types";
import { loadJsBarcode } from "./loadJsBarcode";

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
  };
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  shippingCharge: number;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderNote?: string;
  staffNote?: string;
  courierName?: string;
}

export const printInvoice = (
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings
): void => {
  loadJsBarcode()
    .then(() => {
      const htmlContent = settings.template_name
        ? generateTemplateHTML(settings.template_name, invoiceData, settings)
        : generateDefaultInvoiceHTML(invoiceData, settings);

      // Direct print without modal
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            printWindow.close();
          }, 1000); // Increased timeout for barcode generation
        };
      }
    })
    .catch(() => {
      // Fallback without barcode if JsBarcode fails to load
      const htmlContent = generateDefaultInvoiceHTML(invoiceData, {
        ...settings,
        enable_barcode: false,
      });

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            printWindow.close();
          }, 500);
        };
      }
    });
};

export const generateTemplateHTML = (
  templateName: string,
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  switch (templateName.toLowerCase()) {
    case "default":
      return generateDefaultInvoiceHTML(invoiceData, {
        ...settings,
        invoice_color: "#333333",
      });
    default:
      return generateDefaultInvoiceHTML(invoiceData, settings);
  }
};

export const formatCurrency = (amount: number): string => {
  return `৳${(amount / 100).toFixed(2)}`;
};
