import { z } from "zod";

export const OrderTagSchema = z.object({
  name: z
    .string()
    .min(1, "Order tag name is required")
    .max(100, "Name cannot exceed 100 characters"),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  is_active: z.boolean().default(true),
});

export type OrderTagInput = z.infer<typeof OrderTagSchema>;
