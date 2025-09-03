import z from "zod";

// Validation schema for query parameters
export const querySchema = z
  .object({
    entity_type: z
      .enum([
        "Product",
        "Order",
        "Transaction",
        "User",
        "Other",
        "template-selection",
      ])
      .optional(),
    entity_id: z.string().optional(),
    page: z
      .string()
      .transform((val) => parseInt(val))
      .refine((val) => val > 0, { message: "Page must be a positive integer" })
      .default(1),
    limit: z
      .string()
      .transform((val) => parseInt(val))
      .refine((val) => val > 0 && val <= 100, {
        message: "Limit must be between 1 and 100",
      })
      .default(10),
  })
  .strict();
