import { z } from "zod";

export const preOrderValidationSchema = z.object({
  customer: z.object({
    name: z.string().min(1, "Customer name is required"),
    phone: z.string().min(11, "Phone number must be at least 11 digits"),
    alternative_phone: z.string().optional(),
    address: z.string().min(1, "Address is required"),
    district: z.string().min(1, "District is required"),
    thana: z.string().optional(),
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
    thana: z.string().optional(),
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
  followup_date: z
    .string()
    .optional()
    .refine((date) => {
      if (!date) return true;
      const today = new Date();
      const followupDate = new Date(date);
      return followupDate >= today;
    }, "Followup date must be today or in the future"),
  followup_notes: z
    .string()
    .max(1000, "Notes cannot exceed 1000 characters")
    .optional(),
  followup_status: z
    .enum(["pending", "contacted", "closed", "lost"], {
      message: "Please select a valid status",
    })
    .default("pending"),
  is_star_lead: z.boolean().default(false),
  assigned_to: z.string().optional().or(z.literal("")),
  order_source: z.string().optional().or(z.literal("")),
  order_tag: z.string().optional().or(z.literal("")),
  paid_amount: z
    .number()
    .min(0, "Paid amount cannot be negative")
    .max(1000000, "Paid amount seems too high")
    .default(0),
  payment_note: z
    .string()
    .max(500, "Payment note cannot exceed 500 characters")
    .optional(),
});

export type PreOrderFormData = z.infer<typeof preOrderValidationSchema>;
export type PreOrderFilterData = z.infer<typeof preOrderFilterSchema>;
export type PreOrderEditFormData = z.infer<typeof preOrderEditValidationSchema>;
