import { z } from "zod";

export const createProductComboSchema = z.object({
  combo_product_id: z.string().min(1, "Combo product ID is required"),
  product_id: z.string().min(1, "Product ID is required"),
  quantity: z.number().min(1, "Quantity must be at least 1").default(1),
});

export const createComboProductSchema = z
  .object({
    title: z
      .string()
      .min(2, "Title must be at least 2 characters long")
      .max(200, "Title cannot exceed 200 characters")
      .trim(),
    category_id: z.string().min(1, "Category is required"),
    brand: z.string().min(1, "Brand is required").optional(),
    subtitle: z
      .string()
      .max(150, "Subtitle cannot exceed 150 characters")
      .trim()
      .optional(),
    short_description: z
      .string()
      .max(500, "Short description cannot exceed 500 characters")
      .trim()
      .optional(),
    long_description: z
      .string()
      .max(5000, "Long description cannot exceed 5000 characters")
      .trim()
      .optional(),
    images: z
      .array(z.string().url("Each image must be a valid URL"))
      .default([]),
    slug: z
      .string()
      .min(1, "Slug is required")
      .regex(
        /^[a-z0-9-]+$/,
        "Slug can only contain lowercase letters, numbers, and hyphens"
      )
      .optional(),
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
    barcode: z.number().min(0, "Barcode must be a positive number").optional(),
    shipping_weight: z
      .number()
      .min(0, "Shipping weight must be at least 0")
      .optional(),
    status: z.enum(["active", "inactive"]).default("active"),
    is_landing: z.boolean().default(false),
    combo_items: z
      .array(
        z.object({
          product_id: z.string().min(1, "Product ID is required"),
          quantity: z.number().min(1, "Quantity must be at least 1").default(1),
        })
      )
      .min(1, "At least one combo item is required"),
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

export const updateProductComboSchema = createProductComboSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateProductComboInput = z.infer<typeof createProductComboSchema>;
export type CreateComboProductInput = z.infer<typeof createComboProductSchema>;
export type UpdateProductComboInput = z.infer<typeof updateProductComboSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
