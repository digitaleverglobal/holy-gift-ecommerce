import { z } from "zod";

export const createCampaignSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  description: z
    .string()
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional(),
  photo: z.string().url("Photo must be a valid URL").optional(),
  cover_photo: z.string().url("Cover photo must be a valid URL").optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});
// Form validation schema
export const createCampaignFormSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Title must be at least 3 characters" })
    .max(100, { message: "Title must be less than 100 characters" }),
  description: z
    .string()
    .min(10, { message: "Description must be at least 10 characters" }),
  status: z.enum(["active", "inactive"], {
    message: "Please select a status",
  }),
});
export const updateCampaignSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim()
    .optional(),
  description: z
    .string()
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional(),
  photo: z
    .string()
    .url("Photo must be a valid URL")
    .optional()
    .or(z.literal("")),
  cover_photo: z
    .string()
    .url("Cover photo must be a valid URL")
    .optional()
    .or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
