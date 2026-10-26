// validations/categorySchema.ts
import { z } from "zod";
const categoryValidationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase and hyphenated"),
  parent_category: z.string().optional(),
  short_description: z.string().optional(),
  description: z.string().optional(),
  image_url: z.string().optional(),
  // Hero banner (title/subtitle are HTML with inline styles)
  banner_title: z.string().optional(),
  banner_subtitle: z.string().optional(),
});
const updateCategorySchema = categoryValidationSchema.partial();

export type CategoryInput = z.infer<typeof categoryValidationSchema>;

export const CategoryValidation = {
  categoryValidationSchema,
  updateCategorySchema,
};
