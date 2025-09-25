// lib/schemas/invoiceSettingsSchema.ts
import { z } from "zod";

// ✅ Create Schema
export const createInvoiceSettingsSchema = z.object({
  template_name: z.string().default(""),
  pos_template: z.string().default(""),
  print_double: z.boolean().default(false),
  alert_second_print: z.boolean().default(false),
  invoice_color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color")
    .default("#000000"),
  order_prefix: z.string().min(1).default("INV-"),
  enable_logo: z.boolean().default(true),
  enable_courier_name: z.boolean().default(true),
  enable_barcode: z.boolean().default(true),
  enable_barcode_number: z.boolean().default(true),
  hide_customer_address: z.boolean().default(false),
  show_invoice_serial: z.boolean().default(true),
  show_delivery_note: z.boolean().default(true),
  show_packing_note: z.boolean().default(true),
  show_product_info: z.boolean().default(true),
  show_product_sku: z.boolean().default(true),
  header_text: z.string().default(""),
  footer_text: z.string().default(""),
  order_by: z.enum(["invoice_id", "product_title"]).default("invoice_id"),
});

// ✅ Update Schema (all fields optional)
export const updateInvoiceSettingsSchema =
  createInvoiceSettingsSchema.partial();

// ✅ Inferred Types
export type InvoiceSettingsInput = z.infer<typeof createInvoiceSettingsSchema>;
export type InvoiceSettingsUpdateInput = z.infer<
  typeof updateInvoiceSettingsSchema
>;
