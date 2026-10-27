import { z } from "zod";

// Offer products schema
const productOfferSchema = z
  .object({
    title: z.string().min(1, "Offer title is required"),
    description: z.string().optional(),
    offer_type: z.enum(["percentage", "value", "free_delivery"]),
    value: z.number().min(0, "Offer value must be at least 0"),
    validity: z.number().optional(), // in hours
    products: z
      .array(z.string())
      .min(1, "At least one product must be selected"),
  })
  .optional();

// Product validation schema for form inputs
const productValidationSchema = z
  .object({
    title: z.string().min(1, "Product title is required"),
    subtitle: z.string().optional(),
    category_id: z.string().min(1, "Category is required"),
    brand: z.string().optional(),
    status: z.enum(["active", "inactive"]),
    short_description: z.string().optional(),
    long_description: z.string().optional(),
    images: z.array(z.string()),
    slug: z.string().min(1, "Slug is required"),
    SKU: z.string().optional(),
    regular_price: z.string().min(1, "Regular price is required"),
    special_price: z.string().optional(),
    barcode: z.string().optional(),
    shipping_weight: z.string().optional(),
    type: z.enum(["single", "combo", "raw-material"]),
    payment_option: z.enum(["partial-payment", "full-payment", "no-payment"]),
    partial_payment_amount: z.string().optional(),
    is_add_to_cart: z.boolean().optional(),
    free_delivery_eligible: z.boolean().optional(),
    delivery_charge_inside_dhaka: z.string().optional(),
    delivery_charge_outside_dhaka: z.string().optional(),
    combo_items: z
      .array(
        z.object({
          product_id: z.string(),
        }),
      )
      .optional(),
    offer_products: productOfferSchema,
  })
  .refine(
    (data) => {
      // If it's a combo product, it must have combo items
      if (data.type === "combo") {
        return data.combo_items && data.combo_items.length > 0;
      }
      return true;
    },
    {
      message: "Combo products must have at least one product selected",
      path: ["combo_items"],
    },
  )
  .refine(
    (data) => {
      // If payment option is partial-payment, partial_payment_amount is required
      if (data.payment_option === "partial-payment") {
        return (
          data.partial_payment_amount &&
          parseFloat(data.partial_payment_amount) > 0
        );
      }
      return true;
    },
    {
      message: "Partial payment amount is required and must be greater than 0",
      path: ["partial_payment_amount"],
    },
  );

export const createProductSchema = z
  .object({
    title: z
      .string()
      .min(2, "Title must be at least 2 characters long")
      .max(200, "Title cannot exceed 200 characters")
      .trim(),
    category_id: z.string().min(1, "Category is required"),
    brand: z.string().optional(),
    subtitle: z
      .string()
      .max(150, "Subtitle cannot exceed 150 characters")
      .trim()
      .optional(),
    short_description: z.string().trim().optional(),
    long_description: z.string().trim().optional(),
    images: z.array(z.string()).default([]),
    slug: z
      .string()
      .min(1, "Slug is required")
      .regex(
        /^[a-z0-9-]+$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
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
    barcode: z.string().min(1, "Barcode is required"),
    shipping_weight: z
      .number()
      .min(0, "Shipping weight must be at least 0")
      .optional(),
    type: z.enum(["single", "combo", "raw-material"]).default("single"),
    status: z.enum(["active", "inactive"]).default("active"),
    payment_option: z
      .enum(["partial-payment", "full-payment", "no-payment"])
      .default("no-payment"),
    partial_payment_amount: z
      .number()
      .min(0, "Partial payment amount must be at least 0")
      .optional(),
    is_add_to_cart: z.boolean().optional().default(false),
    free_delivery_eligible: z.boolean().optional().default(false),
    delivery_charge_inside_dhaka: z
      .number()
      .min(0, "Inside Dhaka delivery charge must be at least 0")
      .nullable()
      .optional(),
    delivery_charge_outside_dhaka: z
      .number()
      .min(0, "Outside Dhaka delivery charge must be at least 0")
      .nullable()
      .optional(),
    gift_product: z
      .object({
        product_id: z.string(),
        variant_ids: z.array(z.string()).min(1),
        price: z.number().min(0),
        required_quantity: z.number().int().min(1).optional(),
        gift_quantity: z.number().int().min(1).optional(),
      })
      .nullable()
      .optional(),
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
    },
  )
  .refine(
    (data) => {
      // If payment option is partial-payment, partial_payment_amount is required
      if (data.payment_option === "partial-payment") {
        return (
          data.partial_payment_amount !== undefined &&
          data.partial_payment_amount > 0
        );
      }
      return true;
    },
    {
      message: "Partial payment amount is required and must be greater than 0",
      path: ["partial_payment_amount"],
    },
  );

// For updates, create a schema where all fields are optional, then apply refinements
// We cannot use .partial() on refined schemas, so we make fields optional explicitly
const baseUpdateSchema = z
  .object({
    title: z
      .string()
      .min(2, "Title must be at least 2 characters long")
      .max(200, "Title cannot exceed 200 characters")
      .trim()
      .optional(),
    category_id: z.string().min(1, "Category is required").optional(),
    brand: z.string().optional(),
    subtitle: z
      .string()
      .max(150, "Subtitle cannot exceed 150 characters")
      .trim()
      .optional(),
    short_description: z.string().trim().optional(),
    long_description: z.string().trim().optional(),
    images: z.array(z.string()).optional(),
    slug: z
      .string()
      .min(1, "Slug is required")
      .regex(
        /^[a-z0-9-]+$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
      )
      .optional(),
    SKU: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .optional(),
    regular_price: z
      .number()
      .min(0, "Regular price must be at least 0")
      .optional(),
    special_price: z
      .number()
      .min(0, "Special price must be at least 0")
      .optional(),
    barcode: z.string().min(1, "Barcode is required").optional(),
    shipping_weight: z
      .number()
      .min(0, "Shipping weight must be at least 0")
      .optional(),
    type: z.enum(["single", "combo", "raw-material"]).optional(),
    status: z.enum(["active", "inactive"]).optional(),
    payment_option: z
      .enum(["partial-payment", "full-payment", "no-payment"])
      .optional(),
    partial_payment_amount: z
      .number()
      .min(0, "Partial payment amount must be at least 0")
      .optional(),
    is_add_to_cart: z.boolean().optional(),
    free_delivery_eligible: z.boolean().optional(),
    delivery_charge_inside_dhaka: z
      .number()
      .min(0, "Inside Dhaka delivery charge must be at least 0")
      .nullable()
      .optional(),
    delivery_charge_outside_dhaka: z
      .number()
      .min(0, "Outside Dhaka delivery charge must be at least 0")
      .nullable()
      .optional(),
    gift_product: z
      .object({
        product_id: z.string(),
        variant_ids: z.array(z.string()).min(1),
        price: z.number().min(0),
        required_quantity: z.number().int().min(1).optional(),
        gift_quantity: z.number().int().min(1).optional(),
      })
      .nullable()
      .optional(),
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
    },
  )
  .refine(
    (data) => {
      // If payment option is partial-payment, partial_payment_amount is required
      if (data.payment_option === "partial-payment") {
        return (
          data.partial_payment_amount !== undefined &&
          data.partial_payment_amount > 0
        );
      }
      return true;
    },
    {
      message: "Partial payment amount is required and must be greater than 0",
      path: ["partial_payment_amount"],
    },
  );

export const updateProductSchema = baseUpdateSchema;

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type ProductInput = z.infer<typeof productValidationSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;

export const ProductValidation = {
  productValidationSchema,
  createProductSchema,
  updateProductSchema,
  paginationSchema,
};
