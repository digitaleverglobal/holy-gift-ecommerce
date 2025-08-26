import { z } from "zod";

// ✅ Create Schema
export const createPaymentHistorySchema = z.object({
  supplier_id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ObjectId"),
  payment_date: z.string().datetime(), // ISO string
  amount: z.number().nonnegative(),
  payment_note: z.string().optional(),
});

// ✅ Update Schema (all fields optional)
export const updatePaymentHistorySchema = createPaymentHistorySchema.partial();

// ✅ Inferred Types
export type PaymentHistoryInput = z.infer<typeof createPaymentHistorySchema>;
export type PaymentHistoryUpdateInput = z.infer<
  typeof updatePaymentHistorySchema
>;
