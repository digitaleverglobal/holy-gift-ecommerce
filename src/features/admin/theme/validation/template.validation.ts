import z from "zod";

// Validation schemas
export const createTemplateSelectionSchema = z
  .object({
    template_number: z.union([z.literal(1), z.literal(2)]),
  })
  .strict();

export const updateTemplateSelectionSchema = z
  .object({
    template_number: z.union([z.literal(1), z.literal(2)]),
  })
  .strict();
