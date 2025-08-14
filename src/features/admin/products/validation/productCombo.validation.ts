import { z } from "zod";

export const createProductComboSchema = z.object({
  combo_product_id: z.string().min(1, "Combo product ID is required"),
  product_id: z.string().min(1, "Product ID is required"),
  quantity: z.number().min(1, "Quantity must be at least 1").default(1),
});

export const updateProductComboSchema = createProductComboSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateProductComboInput = z.infer<typeof createProductComboSchema>;
export type UpdateProductComboInput = z.infer<typeof updateProductComboSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
