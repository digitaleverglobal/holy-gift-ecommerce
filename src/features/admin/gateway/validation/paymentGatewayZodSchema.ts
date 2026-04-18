// import { z } from "zod";

// const baseSchema = z.object({
//   title: z.string().min(1, "Please enter a gateway title").max(100),
//   description: z.string().max(500).optional(),
//   status: z.enum(["active", "inactive"], {
//     message: "Please select a valid status",
//   }),
//   charge_option: z.enum(
//     ["full_payment", "delivery_charge_only", "percentage", "fixed_amount"],
//     { message: "Please select a valid charge option" }
//   ),
// });

// // COD
// const codSchema = baseSchema.extend({
//   type: z.literal("cod"),
// });

// // SSLCommerz
// const sslcommerzSchema = baseSchema.extend({
//   type: z.literal("sslcommerz"),
//   store_id: z.string().min(1, "Store ID is required"),
//   store_password: z.string().min(1, "Store Password is required"),
// });

// // bKash
// const bkashSchema = baseSchema.extend({
//   type: z.literal("bkash"),
//   app_key: z.string().min(1, "App Key is required"),
//   app_secret: z.string().min(1, "App Secret is required"),
//   username: z.string().min(1, "Username is required"),
//   password: z.string().min(1, "Password is required"),
// });

// // Extra validation for percentage & fixed
// const withPercentage = z.object({
//   charge_option: z.literal("percentage"),
//   percentage_value: z.number().min(1).max(100),
// });

// const withFixedAmount = z.object({
//   charge_option: z.literal("fixed_amount"),
//   fixed_amount: z.number().min(1),
// });

// export const PaymentGatewaySchema = z.union([
//   codSchema,
//   sslcommerzSchema
//     .extend(withPercentage.partial().shape)
//     .extend(withFixedAmount.partial().shape),
//   bkashSchema
//     .extend(withPercentage.partial().shape)
//     .extend(withFixedAmount.partial().shape),
// ]);

// export const UpdateGatewaySchema = z.union([
//   codSchema.partial(),
//   sslcommerzSchema.partial(),
//   bkashSchema.partial(),
// ]);

// export type PaymentGatewayInput = z.infer<typeof PaymentGatewaySchema>;

import { z } from "zod";

const baseSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  charge_option: z
    .enum([
      "full_payment",
      "delivery_charge_only",
      "percentage",
      "fixed_amount",
    ])
    .optional(),
});

// COD
const codSchema = baseSchema.extend({
  type: z.literal("cod"), // REQUIRED
});

// SSLCommerz
const sslcommerzSchema = baseSchema.extend({
  type: z.literal("sslcommerz"), // REQUIRED
  store_id: z.string().min(1).optional(),
  store_password: z.string().min(1).optional(),
  percentage_value: z.number().min(1).max(100).optional(),
  fixed_amount: z.number().min(1).optional(),
});

// bKash
const bkashSchema = baseSchema.extend({
  type: z.literal("bkash"), // REQUIRED
  app_key: z.string().min(1).optional(),
  app_secret: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(1).optional(),
  percentage_value: z.number().min(1).max(100).optional(),
  fixed_amount: z.number().min(1).optional(),
});

// **Partial update schema: keep type required, other fields optional**
export const UpdateGatewaySchema = z.discriminatedUnion("type", [
  codSchema,
  sslcommerzSchema,
  bkashSchema,
]);
