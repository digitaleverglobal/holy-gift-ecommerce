import { z } from "zod";

export const createCampaignSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  description: z
    .string()
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional(),
  images: z
    .array(z.string().url("Each image must be a valid URL"))
    .min(1, "At least one image is required")
    .max(10, "Maximum 10 images allowed"),
  is_show_home_page: z.boolean().default(false),
  ending_date: z.string().refine((date) => new Date(date) > new Date(), {
    message: "Campaign ending date must be in the future",
  }),
  product_variants: z
    .array(z.string())
    .min(1, "At least one product variant is required"),
  status: z.enum(["active", "inactive", "expired"]).default("active"),
});
// Form validation schema
export const createCampaignFormSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Title must be at least 3 characters" })
    .max(100, { message: "Title must be less than 100 characters" }),
  description: z
    .string()
    .min(10, { message: "Description must be at least 10 characters" }),
  is_show_home_page: z.boolean(),
  ending_date: z
    .string()
    .min(1, { message: "Ending date is required" })
    .refine((date) => new Date(date) > new Date(), {
      message: "Campaign ending date must be in the future",
    }),
  status: z.enum(["active", "inactive", "expired"], {
    message: "Please select a status",
  }),
});

// Edit form validation schema
export const editCampaignFormSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Title must be at least 3 characters" })
    .max(100, { message: "Title must be less than 100 characters" }),
  description: z
    .string()
    .min(10, { message: "Description must be at least 10 characters" }),
  is_show_home_page: z.boolean(),
  ending_date: z.string().min(1, { message: "Ending date is required" }),
  status: z.enum(["active", "inactive", "expired"], {
    message: "Please select a status",
  }),
});
export const updateCampaignSchema = z.object({
  title: z
    .string()
    .min(2, "Title must be at least 2 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim()
    .optional(),
  description: z
    .string()
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional(),
  images: z
    .array(z.string().url("Each image must be a valid URL"))
    .min(1, "At least one image is required")
    .max(10, "Maximum 10 images allowed")
    .optional(),
  is_show_home_page: z.boolean().optional(),
  ending_date: z
    .string()
    .refine((date) => new Date(date) > new Date(), {
      message: "Campaign ending date must be in the future",
    })
    .optional(),
  product_variants: z
    .array(z.string())
    .min(1, "At least one product variant is required")
    .optional(),
  status: z.enum(["active", "inactive", "expired"]).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type CreateCampaignFormInput = z.infer<typeof createCampaignFormSchema>;
export type EditCampaignFormInput = z.infer<typeof editCampaignFormSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
