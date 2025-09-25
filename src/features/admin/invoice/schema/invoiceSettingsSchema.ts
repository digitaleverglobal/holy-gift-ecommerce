// models/invoiceSettings.ts
import mongoose, { Schema } from "mongoose";
import { IInvoiceSettings } from "../types/invoice.types";

const invoiceSettingsSchema = new Schema<IInvoiceSettings>(
  {
    template_name: { type: String, default: "" },
    pos_template: { type: String, default: "" },
    print_double: { type: Boolean, default: false },
    alert_second_print: { type: Boolean, default: false },
    invoice_color: { type: String, default: "#000000" },
    order_prefix: { type: String, default: "INV-" },
    enable_logo: { type: Boolean, default: true },
    enable_courier_name: { type: Boolean, default: true },
    enable_barcode: { type: Boolean, default: true },
    enable_barcode_number: { type: Boolean, default: true },
    hide_customer_address: { type: Boolean, default: false },
    show_invoice_serial: { type: Boolean, default: true },
    show_delivery_note: { type: Boolean, default: true },
    show_packing_note: { type: Boolean, default: true },
    show_product_info: { type: Boolean, default: true },
    show_product_sku: { type: Boolean, default: true },
    header_text: { type: String, default: "" },
    footer_text: { type: String, default: "" },
    order_by: {
      type: String,
      enum: ["invoice_id", "product_title"],
      default: "invoice_id",
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

export const InvoiceSettingsModel =
  mongoose.models.InvoiceSettings ||
  mongoose.model<IInvoiceSettings>("InvoiceSettings", invoiceSettingsSchema);
