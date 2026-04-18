import { z } from "zod";

export const orderLimiterSettingsSchema = z.object({
  enable_order_limiter: z.boolean(),

  time_limit_minutes: z
    .number()
    .min(1, "Time limit must be at least 1 minute")
    .max(10080, "Time limit cannot exceed 1 week (10080 minutes)"),

  maximum_orders: z
    .number()
    .min(1, "Maximum orders must be at least 1")
    .max(100, "Maximum orders cannot exceed 100"),

  check_by_device_id: z.boolean(),
  check_by_ip_address: z.boolean(),
  check_by_phone_number: z.boolean(),

  enable_success_rate_blocking: z.boolean(),

  minimum_success_rate: z
    .number()
    .min(0, "Minimum success rate cannot be less than 0")
    .max(100, "Minimum success rate cannot exceed 100"),

  success_rate_failure_message: z
    .string()
    .trim()
    .max(500, "Success rate failure message cannot exceed 500 characters"),

  custom_message: z
    .string()
    .trim()
    .max(500, "Custom message cannot exceed 500 characters"),
});

// Custom validation to ensure at least one check method is enabled when order limiter is active
export const orderLimiterSettingsSchemaWithCustomValidation =
  orderLimiterSettingsSchema.refine(
    (data) => {
      if (data.enable_order_limiter) {
        return (
          data.check_by_device_id ||
          data.check_by_ip_address ||
          data.check_by_phone_number
        );
      }
      return true;
    },
    {
      message:
        "At least one check method must be enabled when order limiter is active",
      path: ["check_methods"], // This will be the field name for the error
    }
  );

export type OrderLimiterSettingsFormData = z.infer<
  typeof orderLimiterSettingsSchema
>;
