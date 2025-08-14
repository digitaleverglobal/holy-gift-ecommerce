import { z } from "zod";

export const createProductVariantSchema = z
  .object({
    product_id: z.string().min(1, "Product ID is required"),
    SKU: z
      .string()
      .min(1, "SKU is required")
      .trim()
      .transform((val) => val.toUpperCase()),
    regular_price: z.number().min(0, "Regular price must be at least 0"),
    special_price: z
      .number()
      .min(0, "Special price must be at least 0")
      .optional(),
    stock: z.number().min(0, "Stock must be at least 0").default(0),
  })
  .refine(
    (data) => {
      if (data.special_price && data.regular_price) {
        return data.special_price < data.regular_price;
      }
      return true;
    },
    {
      message: "Special price must be less than regular price",
      path: ["special_price"],
    }
  );

export const updateProductVariantSchema = createProductVariantSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateProductVariantInput = z.infer<
  typeof createProductVariantSchema
>;
export type UpdateProductVariantInput = z.infer<
  typeof updateProductVariantSchema
>;
export type PaginationInput = z.infer<typeof paginationSchema>;
