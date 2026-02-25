import { z } from "zod";

const applicableTypeEnum = z.enum(["all", "products", "categories"], {
  message: "Applicable type must be either 'all', 'products', or 'categories'",
});

export const createCouponSchema = z
  .object({
    coupon_code: z
      .string()
      .min(1, "Coupon code is required")
      .trim()
      .toUpperCase(),
    description: z.string().optional(),
    maximum_use: z.coerce
      .number()
      .min(1, "Maximum use must be at least 1")
      .default(1),
    discount_type: z.enum(["percentage", "amount"], {
      message: "Discount type must be either 'percentage' or 'amount'",
    }),
    coupon_amount: z.coerce
      .number()
      .min(0.01, "Coupon amount must be greater than 0"),
    expiry_date: z.string().min(1, "Expiry date is required"),
    // New applicability fields
    applicable_type: applicableTypeEnum.default("all"),
    applicable_products: z.array(z.string()).optional().default([]),
    applicable_categories: z.array(z.string()).optional().default([]),
    // Exclusion fields - products in these categories/brands will NOT receive discount
    excluded_categories: z.array(z.string()).optional().default([]),
    excluded_brands: z.array(z.string()).optional().default([]),
    // Minimum purchase amount for coupon to be applicable
    minimum_purchase: z.coerce
      .number()
      .min(0, "Minimum purchase cannot be negative")
      .default(0),
  })
  .refine(
    (data) => {
      if (data.discount_type === "percentage") {
        return data.coupon_amount <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["coupon_amount"],
    }
  )
  .refine(
    (data) => {
      // If applicable_type is "products", applicable_products must not be empty
      if (data.applicable_type === "products") {
        return data.applicable_products && data.applicable_products.length > 0;
      }
      return true;
    },
    {
      message: "At least one product must be selected when applicable type is 'products'",
      path: ["applicable_products"],
    }
  )
  .refine(
    (data) => {
      // If applicable_type is "categories", applicable_categories must not be empty
      if (data.applicable_type === "categories") {
        return (
          data.applicable_categories && data.applicable_categories.length > 0
        );
      }
      return true;
    },
    {
      message: "At least one category must be selected when applicable type is 'categories'",
      path: ["applicable_categories"],
    }
  );

export const updateCouponSchema = z
  .object({
    coupon_code: z
      .string()
      .min(1, "Coupon code is required")
      .trim()
      .toUpperCase()
      .optional(),
    description: z.string().optional(),
    maximum_use: z.coerce
      .number()
      .min(1, "Maximum use must be at least 1")
      .optional(),
    discount_type: z
      .enum(["percentage", "amount"], {
        message: "Discount type must be either 'percentage' or 'amount'",
      })
      .optional(),
    coupon_amount: z.coerce
      .number()
      .min(0.01, "Coupon amount must be greater than 0")
      .optional(),
    expiry_date: z.string().optional(),
    // New applicability fields
    applicable_type: applicableTypeEnum.optional(),
    applicable_products: z.array(z.string()).optional(),
    applicable_categories: z.array(z.string()).optional(),
    // Exclusion fields - products in these categories/brands will NOT receive discount
    excluded_categories: z.array(z.string()).optional(),
    excluded_brands: z.array(z.string()).optional(),
    // Minimum purchase amount for coupon to be applicable
    minimum_purchase: z.coerce
      .number()
      .min(0, "Minimum purchase cannot be negative")
      .optional(),
  })
  .refine(
    (data) => {
      if (data.discount_type === "percentage" && data.coupon_amount) {
        return data.coupon_amount <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["coupon_amount"],
    }
  )
  .refine(
    (data) => {
      // If applicable_type is "products", applicable_products must not be empty
      if (data.applicable_type === "products") {
        return (
          data.applicable_products && data.applicable_products.length > 0
        );
      }
      return true;
    },
    {
      message: "At least one product must be selected when applicable type is 'products'",
      path: ["applicable_products"],
    }
  )
  .refine(
    (data) => {
      // If applicable_type is "categories", applicable_categories must not be empty
      if (data.applicable_type === "categories") {
        return (
          data.applicable_categories && data.applicable_categories.length > 0
        );
      }
      return true;
    },
    {
      message: "At least one category must be selected when applicable type is 'categories'",
      path: ["applicable_categories"],
    }
  );

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const couponIdSchema = z.object({
  id: z.string().min(1, "Coupon ID is required"),
});

// Coupon status validation
export const couponStatusSchema = z.object({
  status: z.enum(["active", "inactive", "expired"], {
    message: "Status must be either 'active', 'inactive', or 'expired'",
  }),
});

// Bulk operations validation
export const bulkCouponUpdateSchema = z.object({
  coupon_ids: z
    .array(z.string().min(1, "Coupon ID is required"))
    .min(1, "At least one coupon ID is required"),
  status: z.enum(["active", "inactive"]).optional(),
});

// Cart item for coupon validation
export const cartItemSchema = z.object({
  product_id: z.string().min(1, "Product ID is required"),
  category_id: z.string().optional(),
  category_ids: z.array(z.string()).optional(),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  price: z.number().min(0, "Price must be non-negative"),
});

// Coupon code validation with cart items
export const validateCouponSchema = z.object({
  coupon_code: z.string().min(1, "Coupon code is required"),
  items: z.array(cartItemSchema).optional(),
  // For backward compatibility
  order_total: z.coerce.number().min(0, "Order total must be valid").optional(),
});
