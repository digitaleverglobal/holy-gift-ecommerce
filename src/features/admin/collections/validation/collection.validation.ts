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
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description cannot exceed 1000 characters")
    .trim(),
  image: z.string().url("Image must be a valid URL").optional(),
  cover_photo: z.string().url("Cover photo must be a valid URL").optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const updateCollectionSchema = createCollectionSchema.partial().extend({
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional()
    .refine((val) => !val || val.length >= 10, {
      message: "Description must be at least 10 characters when provided",
    }),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;

export const createCollectionFormSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title cannot exceed 200 characters"),
  translation: z.string().optional(),
  priority: z.number().min(0, "Priority must be at least 0"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description cannot exceed 1000 characters"),
  status: z.enum(["active", "inactive"]),
});
// export const createCollectionSchema = z.object({
//   title: z
//     .string()
//     .min(3, "Title must be at least 3 characters")
//     .max(100, "Title must be less than 100 characters"),
//   translation: z
//     .string()
//     .min(3, "Translation must be at least 3 characters")
//     .max(100, "Translation must be less than 100 characters"),
//   priority: z.number().int().min(1).max(4),
//   description: z.string().min(10, "Description must be at least 10 characters"),
//   status: z.enum(["active", "private", "external"]),
// });
