import { z } from "zod";

export const createIncomeSchema = z.object({
  income_date: z.string().min(1, "Income date is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than 0"),
  purpose: z.string().min(1, "Purpose is required"),
  income_note: z.string().optional(),
});

export const updateIncomeSchema = z.object({
  income_date: z.string().min(1, "Income date is required").optional(),
  amount: z.coerce.number().min(1, "Amount must be greater than 0").optional(),
  purpose: z.string().min(1, "Purpose is required").optional(),
  income_note: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const incomeIdSchema = z.object({
  id: z.string().min(1, "Income ID is required"),
});

export const incomeFilterSchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  purpose: z.string().optional(),
  min_amount: z.coerce.number().min(0).optional(),
  max_amount: z.coerce.number().min(0).optional(),
});

export const bulkIncomeDeleteSchema = z.object({
  income_ids: z
    .array(z.string().min(1, "Income ID is required"))
    .min(1, "At least one income ID is required"),
});
