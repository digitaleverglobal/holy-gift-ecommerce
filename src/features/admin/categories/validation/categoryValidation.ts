// validations/categorySchema.ts
import { z } from "zod";

export const categoryValidationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase and hyphenated"),
  short_description: z.string().optional(),
  description: z.string().optional(),
  image_url: z.string().url("Invalid image URL").optional(),
});

export type CategoryInput = z.infer<typeof categoryValidationSchema>;
