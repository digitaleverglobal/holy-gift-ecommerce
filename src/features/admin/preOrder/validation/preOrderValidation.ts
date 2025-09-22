import { z } from "zod";

export const preOrderValidationSchema = z.object({
  customer: z.object({
    name: z.string().min(1, "Customer name is required"),
    phone: z.string().min(11, "Phone number must be at least 11 digits"),
    alternative_phone: z.string().optional(),
    address: z.string().min(1, "Address is required"),
    district: z.string().min(1, "District is required"),
  }),
  items: z
    .array(
      z.object({
        product_variant_id: z.string().min(1, "Product variant ID is required"),
        quantity: z.number().min(1, "Quantity must be at least 1"),
        unit_price: z.number().min(0, "Unit price must be at least 0"),
      })
    )
    .min(1, "At least one item is required"),
  followup_date: z.string().optional(),
  followup_notes: z.string().optional(),
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  paid_amount: z.number().min(0).default(0),
  payment_note: z.string().optional(),
});

export const preOrderFilterSchema = z.object({
  search: z.string().optional(),
  created_from: z.string().optional(),
  created_to: z.string().optional(),
  confirmed_from: z.string().optional(),
  confirmed_to: z.string().optional(),
  followup_from: z.string().optional(),
  followup_to: z.string().optional(),
  followup_status: z
    .enum(["any", "pending", "contacted", "closed", "lost"])
    .optional(),
  is_star_lead: z.enum(["any", "true", "false"]).optional(),
  assigned_to: z.string().optional(),
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  min_order_count: z.string().optional(),
});

export const preOrderEditValidationSchema = z.object({
  customer: z.object({
    name: z.string().min(1, "Customer name is required"),
    phone: z.string().min(11, "Phone number must be at least 11 digits"),
    alternative_phone: z.string().optional(),
    address: z.string().min(1, "Address is required"),
    district: z.string().min(1, "District is required"),
  }),
  followup_date: z.string().optional(),
  followup_notes: z.string().optional(),
  followup_status: z
    .enum(["pending", "contacted", "closed", "lost"])
    .default("pending"),
  is_star_lead: z.boolean().default(false),
  assigned_to: z.string().optional(),
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  paid_amount: z.number().min(0).default(0),
  payment_note: z.string().optional(),
});

export type PreOrderFormData = z.infer<typeof preOrderValidationSchema>;
export type PreOrderFilterData = z.infer<typeof preOrderFilterSchema>;
export type PreOrderEditFormData = z.infer<typeof preOrderEditValidationSchema>;
