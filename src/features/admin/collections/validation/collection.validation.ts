import { z } from "zod";

export const createCollectionSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  translation: z
    .string()
    .max(200, "Translation cannot exceed 200 characters")
    .trim()
    .optional(),
  priority: z.number().min(0, "Priority must be at least 0").default(0),
  description: z
    .string()
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional(),
  image: z.string().url("Image must be a valid URL").optional(),
  cover_photo: z.string().url("Cover photo must be a valid URL").optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
