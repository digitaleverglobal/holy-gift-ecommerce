import { z } from "zod";

// =======================
// StockAdjustment Schema
// =======================
export const stockAdjustmentSchema = z.object({
  note: z.string().optional(),
  items: z.array(
    z.object({
      product_variant_id: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid ObjectId"),
      adjustment_type: z.enum(["increase", "decrease"]),
      adjustment_quantity: z.number().int().positive(),
    })
  ),
});

export const updateStockAdjustmentSchema = stockAdjustmentSchema.partial();

export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;

// =======================
// StockAdjustmentItem Schema
// =======================
export const stockAdjustmentItemSchema = z.object({
  stock_id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid StockAdjustment ID"),
  product_variant_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid ProductVariant ID"),
  adjustment_type: z.enum(["increase", "decrease"]),
  adjustment_quantity: z.number().int().positive(),
});

export const updateStockAdjustmentItemSchema =
  stockAdjustmentItemSchema.partial();

export type StockAdjustmentItemInput = z.infer<
  typeof stockAdjustmentItemSchema
>;
