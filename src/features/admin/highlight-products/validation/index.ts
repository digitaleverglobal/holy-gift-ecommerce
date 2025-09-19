import { z } from "zod";

// Tailwind color classes validation
const tailwindTextColorRegex =
  /^text-(red|blue|green|yellow|purple|pink|indigo|gray|black|white)-(100|200|300|400|500|600|700|800|900)$/;

export const createHighlightProductTypeSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(100, "Title cannot exceed 100 characters")
    .trim(),
  title_color: z
    .string()
    .regex(
      tailwindTextColorRegex,
      "Title color must be a valid Tailwind CSS text color class"
    )
    .optional()
    .default("text-blue-600"),
  display_order: z.number().int().min(1, "Display order must be at least 1"),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  max_products: z
    .number()
    .int()
    .min(1, "Max products must be at least 1")
    .max(10, "Max products cannot exceed 10")
    .optional()
    .default(3),
});

export const updateHighlightProductTypeSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(100, "Title cannot exceed 100 characters")
    .trim()
    .optional(),
  title_color: z
    .string()
    .regex(
      tailwindTextColorRegex,
      "Title color must be a valid Tailwind CSS text color class"
    )
    .optional(),
  display_order: z
    .number()
    .int()
    .min(1, "Display order must be at least 1")
    .optional(),
  status: z.enum(["active", "inactive"]).optional(),
  max_products: z
    .number()
    .int()
    .min(1, "Max products must be at least 1")
    .max(10, "Max products cannot exceed 10")
    .optional(),
});

export const createHighlightProductSchema = z.object({
  highlight_type_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid highlight type ID"),
  product_id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
  display_order: z.number().int().min(1, "Display order must be at least 1"),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const updateHighlightProductSchema = z.object({
  highlight_type_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid highlight type ID")
    .optional(),
  product_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID")
    .optional(),
  display_order: z
    .number()
    .int()
    .min(1, "Display order must be at least 1")
    .optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateHighlightProductTypeInput = z.infer<
  typeof createHighlightProductTypeSchema
>;
export type UpdateHighlightProductTypeInput = z.infer<
  typeof updateHighlightProductTypeSchema
>;
export type CreateHighlightProductInput = z.infer<
  typeof createHighlightProductSchema
>;
export type UpdateHighlightProductInput = z.infer<
  typeof updateHighlightProductSchema
>;
export type PaginationInput = z.infer<typeof paginationSchema>;
