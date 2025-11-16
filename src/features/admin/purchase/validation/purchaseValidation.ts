import { z } from "zod";

// --- Reusable ObjectId validator ---
const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ObjectId");

// --- Purchase Item schema ---
const purchaseItemSchema = z.object({
  product_variant_id: objectId,
  unit_cost: z.number().nonnegative(),
  purchase_unit: z.number().int().positive(), // must be > 0
  subtotal: z.number().nonnegative(),
});

// --- Purchase (master) schema ---
export const purchaseSchema = z.object({
  supplier_id: objectId,
  purchase_date: z.string().datetime(), // ISO date string
  invoice_no: z.string().min(1, "Invoice/Chalan number is required"),
  product_total: z.number().nonnegative(),
  discount_amount: z.number().nonnegative().default(0),
  supplier_payable_amount: z.number().nonnegative(),
  supplier_paid_amount: z.number().nonnegative().default(0),
  supplier_due_now: z.number(),
  supplier_total_due: z.number().nonnegative(),
  other_cost: z.number().nonnegative().default(0),
  grand_total: z.number().nonnegative(),
  purchase_note: z.string().optional(),
  items: z
    .array(purchaseItemSchema)
    .min(1, "At least one purchase item is required"),
});

// --- Update schema (partial) ---
export const updatePurchaseSchema = purchaseSchema.partial().extend({
  purchase_date: z.string().datetime().optional(),
  items: z.array(purchaseItemSchema).optional(),
});

// ✅ Type inference for API layer
export type PurchaseInput = z.infer<typeof purchaseSchema>;
export type PurchaseItemInput = z.infer<typeof purchaseItemSchema>;
