import { z } from "zod";

export const OrderSourceSchema = z.object({
  name: z
    .string()
    .min(1, "Order source name is required")
    .max(100, "Name cannot exceed 100 characters"),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  isActive: z.boolean().default(true),
});

export type OrderSourceInput = z.infer<typeof OrderSourceSchema>;
