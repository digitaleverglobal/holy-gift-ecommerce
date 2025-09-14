import { z } from "zod";

export const OrderSourceSchema = z.object({
  name: z
    .string()
    .min(1, "Order source name is required")
    .max(100, "Name cannot exceed 100 characters"),
  is_active: z.boolean().default(true),
  is_default: z.boolean().optional(),
});

export type OrderSourceInput = z.infer<typeof OrderSourceSchema>;
