import { z } from "zod";

export const purchaseSchema = z.object({
  product_variant_id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ObjectId"),
  supplier_id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ObjectId"),
  purchase_date: z.string().datetime(), // ISO date string
  invoice_no: z.number().int().nonnegative(),
  product_total: z.number().nonnegative(),
  discount_amount: z.number().nonnegative().default(0),
  supplier_payable_amount: z.number().nonnegative(),
  supplier_paid_amount: z.number().nonnegative().default(0),
  supplier_due_now: z.number().nonnegative(),
  supplier_total_due: z.number().nonnegative(),
  other_cost: z.number().nonnegative().default(0),
  grand_total: z.number().nonnegative(),
  purchase_note: z.string().optional(),
});

export const updatePurchaseSchema = purchaseSchema.partial().extend({
  purchase_date: z.string().datetime().optional(),
});
// ✅ Type inference for API layer
export type PurchaseInput = z.infer<typeof purchaseSchema>;
