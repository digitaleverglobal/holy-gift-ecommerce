import { z } from "zod";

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

// Coupon code validation
export const validateCouponSchema = z.object({
  coupon_code: z.string().min(1, "Coupon code is required"),
  order_amount: z.coerce
    .number()
    .min(0, "Order amount must be valid")
    .optional(),
});
