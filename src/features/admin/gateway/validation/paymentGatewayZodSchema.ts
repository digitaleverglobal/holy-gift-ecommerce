import { z } from "zod";

const baseSchema = z.object({
  title: z
    .string()
    .min(1, "Please enter a gateway title")
    .max(100, "Title cannot be longer than 100 characters"),
  description: z
    .string()
    .min(1, "Please enter a description")
    .max(500, "Description cannot be longer than 500 characters"),
  status: z.enum(["active", "inactive"], {
    message: "Please select a valid status",
  }),
  type: z.enum(["sslcommerz", "bkash"], {
    message: "Please select a payment gateway type",
  }),
});

// SSLCommerz
const sslcommerzSchema = baseSchema.extend({
  type: z.literal("sslcommerz"),
  storeId: z.string().min(1, "Store ID is required"),
  storePassword: z.string().min(1, "Store Password is required"),
});

// bKash
const bkashSchema = baseSchema.extend({
  type: z.literal("bkash"),
  appKey: z.string().min(1, "App Key is required"),
  appSecret: z.string().min(1, "App Secret is required"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const PaymentGatewaySchema = z.union([sslcommerzSchema, bkashSchema]);

export const UpdateGatewaySchema = z.union([
  sslcommerzSchema.partial(),
  bkashSchema.partial(),
]);

export type PaymentGatewayInput = z.infer<typeof PaymentGatewaySchema>;
