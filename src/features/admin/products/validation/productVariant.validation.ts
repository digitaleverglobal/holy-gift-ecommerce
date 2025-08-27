import { z } from "zod";

// Schema for individual attribute in a variant
const variantAttributeSchema = z.object({
  attribute_id: z.string().min(1, "Attribute ID is required"),
  items: z.string().min(1, "Attribute item ID is required"),
});

// Schema for individual product variant
const productVariantItemSchema = z.object({
  SKU: z.string().optional(), // Auto-generated, not provided by user
  attributes: z.array(variantAttributeSchema).min(1, "At least one attribute is required"),
  regular_price: z.number().min(0, "Regular price must be at least 0"),
  special_price: z
    .number()
    .min(0, "Special price must be at least 0")
    .optional(),
  unit_price: z.number().min(0, "Unit price must be at least 0"),
  stock: z.string().default("0"),
  variant_type: z.enum(["base", "variant"]).default("variant").optional(),
  variant_wise_image: z
    .array(z.string().url("Invalid image URL"))
    .max(10, "Maximum 10 images allowed per variant")
    .optional()
    .default([]),
  product_unit: z.enum(["kg", "gram", "liter", "ml", "piece", "box", "pack", "meter", "cm"]).default("piece"),
  barcode: z
    .number()
    .int("Barcode must be an integer")
    .min(1000000000000, "Barcode must be 13 digits")
    .max(9999999999999, "Barcode must be 13 digits")
    .optional(),
  shipping_weight: z
    .number()
    .min(0, "Shipping weight must be at least 0")
    .max(50000, "Shipping weight cannot exceed 50kg")
    .optional(),
}).refine(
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

// Schema for bulk variant creation
export const createBulkProductVariantsSchema = z.object({
  product_id: z.string().min(1, "Product ID is required"),
  product_variants: z.array(productVariantItemSchema).min(1, "At least one variant is required"),
});

// Legacy schema for single variant creation (keeping for backward compatibility)
export const createProductVariantSchema = z
  .object({
    product_id: z.string().min(1, "Product ID is required"),
    SKU: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .optional(),
    regular_price: z.number().min(0, "Regular price must be at least 0"),
    special_price: z
      .number()
      .min(0, "Special price must be at least 0")
      .optional(),
    unit_price: z.number().min(0, "Unit price must be at least 0"),
    stock: z.string().default("0"),
    variant_type: z.enum(["base", "variant"]).default("variant"),
    variant_wise_image: z
      .array(z.string().url("Invalid image URL"))
      .max(10, "Maximum 10 images allowed per variant")
      .optional()
      .default([]),
    product_unit: z.enum(["kg", "gram", "liter", "ml", "piece", "box", "pack", "meter", "cm"]).default("piece"),
    barcode: z
      .number()
      .int("Barcode must be an integer")
      .min(1000000000000, "Barcode must be 13 digits")
      .max(9999999999999, "Barcode must be 13 digits")
      .optional(),
    shipping_weight: z
      .number()
      .min(0, "Shipping weight must be at least 0")
      .max(50000, "Shipping weight cannot exceed 50kg")
      .optional(),
    // Optional attributes for auto-generating SKU
    color: z.string().optional(),
    size: z.string().optional(),
    attribute: z.string().optional(),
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

export type CreateBulkProductVariantsInput = z.infer<typeof createBulkProductVariantsSchema>;
export type CreateProductVariantInput = z.infer<typeof createProductVariantSchema>;
export type UpdateProductVariantInput = z.infer<typeof updateProductVariantSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
