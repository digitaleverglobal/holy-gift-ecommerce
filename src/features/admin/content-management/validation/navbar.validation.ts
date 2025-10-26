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

export type CreateNavbarItemSchema = z.infer<typeof createNavbarItemSchema>;
export type UpdateNavbarItemSchema = z.infer<typeof updateNavbarItemSchema>;
export type NavbarItemParamsSchema = z.infer<typeof navbarItemParamsSchema>;
