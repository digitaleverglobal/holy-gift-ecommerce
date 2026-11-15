import { z } from "zod";

// Schema for individual variant attributes
const variantAttributeSchema = z.object({
  attribute_id: z.string().min(1, "Attribute ID is required"),
  items: z.string().min(1, "Attribute item ID is required"),
});

// Schema for individual product variant item in bulk operations
const productVariantItemSchema = z
  .object({
    attributes: z
      .array(variantAttributeSchema)
      .min(1, "At least one attribute is required"),
    regular_price: z.number().min(0, "Regular price must be at least 0"),
    special_price: z
      .number()
      .min(0, "Special price must be at least 0")
      .optional(),
    stock: z.number().min(0, "Stock must be at least 0").default(0),
    unit_price: z.number().min(0, "Unit price must be at least 0").optional(),
    product_unit: z.string().min(1, "Product unit is required").optional(),
    shipping_weight: z
      .number()
      .min(0, "Shipping weight must be at least 0")
      .optional(),
    variant_type: z.enum(["base", "variant"]).default("variant").optional(),
    image_url: z.array(z.string().url("Invalid image URL")).optional(),
    barcode: z.string().optional(),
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

// Schema for bulk product variants creation
export const createBulkProductVariantsSchema = z.object({
  product_id: z.string().min(1, "Product ID is required"),
  product_variants: z
    .array(productVariantItemSchema)
    .min(1, "At least one variant is required"),
});

// Schema for single product variant creation
export const createProductVariantSchema = z
  .object({
    product_id: z.string().min(1, "Product ID is required"),
    attributes: z.array(variantAttributeSchema).optional(),
    regular_price: z.number().min(0, "Regular price must be at least 0"),
    special_price: z
      .number()
      .min(0, "Special price must be at least 0")
      .optional(),
    stock: z.number().min(0, "Stock must be at least 0").default(0),
    variant_type: z.enum(["base", "variant"]).default("variant"),
    image_url: z.array(z.string().url("Invalid image URL")).optional(),
    barcode: z.string().optional(),
    unit_price: z.number().min(0, "Unit price must be at least 0").optional(),
    product_unit: z.string().min(1, "Product unit is required").optional(),
    shipping_weight: z
      .number()
      .min(0, "Shipping weight must be at least 0")
      .optional(),
    SKU: z.string().optional(),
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

export const updateProductVariantSchema = createProductVariantSchema
  .omit({ variant_type: true, image_url: true })
  .extend({
    variant_type: z.enum(["base", "variant"]).optional(), // No default for updates
    // Allow both full URLs and relative paths for updates (e.g., /products/variants/filename.webp)
    image_url: z.array(z.string()).optional(),
  })
  .partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateBulkProductVariantsInput = z.infer<
  typeof createBulkProductVariantsSchema
>;
export type CreateProductVariantInput = z.infer<
  typeof createProductVariantSchema
>;
export type UpdateProductVariantInput = z.infer<
  typeof updateProductVariantSchema
>;
export type PaginationInput = z.infer<typeof paginationSchema>;
