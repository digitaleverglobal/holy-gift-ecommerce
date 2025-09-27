// Updated Invoice utilities with JsBarcode

import { generateStyle1InvoiceHTML } from "../templates/style_1_Template";
import { generateStyle2InvoiceHTML } from "../templates/style_2_Template";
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
  paid?: number;
  paymentStatus: string;
  orderNote?: string;
  staffNote?: string;
  courierName?: string;
}

export const generateTemplateHTML = (
  templateName: string,
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  switch (templateName.toLowerCase()) {
    case "style_1":
      return generateStyle1InvoiceHTML(invoiceData, settings);
    case "style_2":
      return generateStyle2InvoiceHTML(invoiceData, settings);
    default:
      return generateStyle1InvoiceHTML(invoiceData, settings);
  }
};

export const formatCurrency = (amount: number): string => {
  return `৳${amount.toFixed(2)}`;
};
