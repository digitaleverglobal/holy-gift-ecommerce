import { z } from "zod";

// IVR Configuration Schema
export const ivrConfigSchema = z.object({
  enabled: z.boolean().default(false),
  api_key: z.string().min(1, "API Key is required"),
  sender_number: z
    .string()
    .min(10, "Sender number must be at least 10 digits")
    .regex(/^\d+$/, "Sender number must contain only digits"),
  default_language: z.enum(["bn", "en"]).default("bn"),
  confirm_text_bn: z
    .string()
    .min(1, "Bengali confirmation text is required")
    .default(
      "আসসালামু আলাইকুম, {customer_name} সাহেব, হলি গিফট থেকে আপনার অর্ডার {invoice_id} নিশ্চিত করতে ১ চাপুন, আর অর্ডার বাতিল করতে ০ চাপুন। ধন্যবাদ।"
    ),
  confirm_text_en: z
    .string()
    .min(1, "English confirmation text is required")
    .default(
      "Dear customer, your order {invoice_id} has been received at Holy Gift. Please press 1 to confirm your order and press 0 to cancel your order. Thank you."
    ),
  cancel_text_bn: z.string().optional(),
  cancel_text_en: z.string().optional(),
});

export type IVRConfigInput = z.infer<typeof ivrConfigSchema>;

// Send Call Schema
export const sendCallSchema = z.object({
  order_ids: z
    .array(z.string())
    .min(1, "At least one order ID is required")
    .max(100, "Cannot send more than 100 calls at once"),
});

export type SendCallInput = z.infer<typeof sendCallSchema>;

// Fetch Call Logs Schema
export const fetchCallLogsSchema = z.object({
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Use YYYY-MM-DD"),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Use YYYY-MM-DD"),
});

export type FetchCallLogsInput = z.infer<typeof fetchCallLogsSchema>;

// Process Responses Schema
export const processResponsesSchema = z.object({
  order_ids: z.array(z.string()).optional(),
});

export type ProcessResponsesInput = z.infer<typeof processResponsesSchema>;
