import { z } from "zod";

export const createVariantAttributeSchema = z.object({
  variant_id: z.string().min(1, "Variant ID is required"),
  attribute_name: z.string().min(1, "Attribute name is required"),
  attribute_value: z.string().min(1, "Attribute value is required"),
});

export const updateVariantAttributeSchema =
  createVariantAttributeSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateVariantAttributeInput = z.infer<
  typeof createVariantAttributeSchema
>;
export type UpdateVariantAttributeInput = z.infer<
  typeof updateVariantAttributeSchema
>;
export type PaginationInput = z.infer<typeof paginationSchema>;
