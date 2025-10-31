import { z } from "zod";

export const createCashInHandSchema = z.object({
  cash_date: z.string().datetime(),
  amount: z.number().positive("Amount must be greater than 0"),
  note: z.string().max(500, "Note cannot exceed 500 characters").optional(),
});

export const updateCashInHandSchema = z.object({
  cash_date: z.string().datetime().optional(),
  amount: z.number().positive("Amount must be greater than 0").optional(),
  note: z.string().max(500, "Note cannot exceed 500 characters").optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateCashInHandInput = z.infer<typeof createCashInHandSchema>;
export type UpdateCashInHandInput = z.infer<typeof updateCashInHandSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
