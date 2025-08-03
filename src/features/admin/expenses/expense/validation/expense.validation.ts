import { z } from "zod";

export const createExpenseSchema = z.object({
  expense_date: z.string().min(1, "Expense date is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than 0"),
  purpose: z.string().min(1, "Purpose is required"),
  expense_note: z.string().optional(),
});

export const updateExpenseSchema = z.object({
  expense_date: z.string().min(1, "Expense date is required").optional(),
  amount: z.coerce.number().min(1, "Amount must be greater than 0").optional(),
  purpose: z.string().min(1, "Purpose is required").optional(),
  expense_note: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const expenseIdSchema = z.object({
  id: z.string().min(1, "Expense ID is required"),
});

// Expense filtering validation
export const expenseFilterSchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  purpose: z.string().optional(),
  min_amount: z.coerce.number().min(0).optional(),
  max_amount: z.coerce.number().min(0).optional(),
});

// Bulk operations validation
export const bulkExpenseDeleteSchema = z.object({
  expense_ids: z
    .array(z.string().min(1, "Expense ID is required"))
    .min(1, "At least one expense ID is required"),
});
