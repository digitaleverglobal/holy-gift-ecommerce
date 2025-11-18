import { z } from "zod";

export const createBrandSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(100, "Title cannot exceed 100 characters")
    .trim(),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters long")
    .max(100, "Slug cannot exceed 100 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase with hyphens only (e.g., my-brand-name)"
    )
    .trim(),
  translation: z
    .string()
    .max(100, "Translation cannot exceed 100 characters")
    .trim()
    .optional(),
  priority: z.number().min(0, "Priority must be at least 0").default(0),
  description: z
    .string()
    .max(5000, "Description cannot exceed 5000 characters")
    .trim()
    .optional()
    .or(z.literal("")),
  image: z.string().url("Image must be a valid URL").optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const updateBrandSchema = createBrandSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type UpdateBrandInput = z.infer<typeof updateBrandSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
