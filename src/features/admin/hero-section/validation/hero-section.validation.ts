import { z } from "zod";

export const createHeroSectionSchema = z.object({
  banner_image: z.string().optional(),
  feature_product_1: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Feature product 1 must be a valid ObjectId")
    .optional()
    .or(z.literal(""))
    .or(z.literal("none"))
    .transform((val) => (val === "" || val === "none" ? undefined : val)),
  feature_product_2: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Feature product 2 must be a valid ObjectId")
    .optional()
    .or(z.literal(""))
    .or(z.literal("none"))
    .transform((val) => (val === "" || val === "none" ? undefined : val)),
  feature_product_3: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Feature product 3 must be a valid ObjectId")
    .optional()
    .or(z.literal(""))
    .or(z.literal("none"))
    .transform((val) => (val === "" || val === "none" ? undefined : val)),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const updateHeroSectionSchema = createHeroSectionSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateHeroSectionInput = z.infer<typeof createHeroSectionSchema>;
export type UpdateHeroSectionInput = z.infer<typeof updateHeroSectionSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
