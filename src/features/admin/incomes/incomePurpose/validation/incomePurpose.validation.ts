import { z } from "zod";

export const createIncomePurposeSchema = z.object({
  purpose: z
    .string()
    .min(2, "Purpose must be at least 2 characters")
    .max(200, "Purpose cannot exceed 200 characters")
    .trim(),
});

export const updateIncomePurposeSchema = z.object({
  purpose: z
    .string()
    .min(2, "Purpose must be at least 2 characters")
    .max(200, "Purpose cannot exceed 200 characters")
    .trim()
    .optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const incomePurposeIdSchema = z.object({
  id: z.string().min(1, "Income Purpose ID is required"),
});

export const incomePurposeSearchSchema = z.object({
  search: z.string().min(1, "Search term is required").trim(),
});

export const bulkIncomePurposeDeleteSchema = z.object({
  income_purpose_ids: z
    .array(z.string().min(1, "Income Purpose ID is required"))
    .min(1, "At least one income purpose ID is required"),
});
