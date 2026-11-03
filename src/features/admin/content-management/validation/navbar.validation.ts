import { z } from "zod";

export const createNavbarItemSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters")
    .trim(),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(
      /^(\/[\w\-\/]*|https?:\/\/.+)$/,
      "Slug must be a valid path (starting with /) or URL"
    )
    .trim(),
  is_active: z.boolean().optional().default(true),
  priority: z
    .number()
    .min(0, "Priority must be at least 0")
    .optional()
    .default(0),
});

export const updateNavbarItemSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters")
    .trim()
    .optional(),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(
      /^(\/[\w\-\/]*|https?:\/\/.+)$/,
      "Slug must be a valid path (starting with /) or URL"
    )
    .trim()
    .optional(),
  is_active: z.boolean().optional(),
  priority: z.number().min(0, "Priority must be at least 0").optional(),
});

export const navbarItemParamsSchema = z.object({
  id: z.string().min(1, "ID is required"),
});

export const siteConfigSchema = z.object({
  site_name: z
    .string()
    .max(100, "Site name cannot exceed 100 characters")
    .optional(),
  logo: z.string().optional(),
  favicon: z.string().optional(),
  customer_support_number: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[\+]?[0-9\s\-\(\)]{7,20}$/.test(val),
      "Please enter a valid phone number"
    ),
  whatsapp_number: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[\+]?[0-9\s\-\(\)]{7,20}$/.test(val),
      "Please enter a valid WhatsApp number"
    ),
  footer_sub_header: z
    .string()
    .max(500, "Footer sub header cannot exceed 500 characters")
    .optional(),
  office_address: z
    .string()
    .max(1000, "Office address cannot exceed 1000 characters")
    .optional(),
  support_email: z
    .string()
    .trim()
    .max(254, "Support email cannot exceed 254 characters")
    .optional()
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Please enter a valid email address"
    ),
  // Color Configuration Fields
  navbar_bg_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  navbar_text_primary_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  navbar_text_secondary_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  top_navbar_bg_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  top_navbar_text_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  footer_bg_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  footer_text_primary_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
  footer_text_secondary_color: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val),
      "Please enter a valid hex color code"
    ),
});

export type CreateNavbarItemSchema = z.infer<typeof createNavbarItemSchema>;
export type UpdateNavbarItemSchema = z.infer<typeof updateNavbarItemSchema>;
export type NavbarItemParamsSchema = z.infer<typeof navbarItemParamsSchema>;
export type SiteConfigSchema = z.infer<typeof siteConfigSchema>;
