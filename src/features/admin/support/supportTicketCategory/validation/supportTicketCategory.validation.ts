import { z } from "zod";

export const SupportTicketCategoryStatus = z.enum(["active", "inactive"], {
  message: "Status must be active or inactive",
});

export const createSupportTicketCategorySchema = z.object({
  category_name: z
    .string()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name cannot exceed 100 characters")
    .trim(),
  status: SupportTicketCategoryStatus.default("active"),
});

export const updateSupportTicketCategorySchema = z.object({
  category_name: z
    .string()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name cannot exceed 100 characters")
    .trim()
    .optional(),
  status: SupportTicketCategoryStatus.optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const supportTicketCategoryIdSchema = z.object({
  id: z.string().min(1, "Support ticket category ID is required"),
});
