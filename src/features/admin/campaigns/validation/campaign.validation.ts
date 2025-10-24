import { z } from "zod";

export const createCampaignSchema = z.object({
  titles: z
    .array(
      z
        .string()
        .min(2, "Each title must be at least 2 characters long")
        .max(200, "Each title cannot exceed 200 characters")
        .trim()
    )
    .min(1, "At least one title is required")
    .max(5, "Maximum 5 titles allowed"),
  cover_images: z
    .array(z.string().url("Each cover image must be a valid URL"))
    .min(1, "At least one cover image is required")
    .max(10, "Maximum 10 cover images allowed"),
  gallery_images: z
    .array(z.string().url("Each gallery image must be a valid URL"))
    .max(20, "Maximum 20 gallery images allowed")
    .default([]),
  gallery_image_titles: z
    .array(
      z
        .string()
        .min(1, "Gallery image title cannot be empty")
        .max(100, "Gallery image title cannot exceed 100 characters")
        .trim()
    )
    .max(20, "Maximum 20 gallery image titles allowed")
    .default([]),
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
  titles: z
    .array(
      z
        .string()
        .min(3, { message: "Each title must be at least 3 characters" })
        .max(500, { message: "Each title must be less than 500 characters" })
    )
    .min(1, { message: "At least one title is required" })
    .max(5, { message: "Maximum 5 titles allowed" }),
  gallery_image_titles: z.array(
    z
      .string()
      .min(1, { message: "Gallery image title cannot be empty" })
      .max(100, {
        message: "Gallery image title must be less than 100 characters",
      })
  ),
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
  titles: z
    .array(
      z
        .string()
        .min(3, { message: "Each title must be at least 3 characters" })
        .max(500, { message: "Each title must be less than 500 characters" })
    )
    .min(1, { message: "At least one title is required" })
    .max(5, { message: "Maximum 5 titles allowed" }),
  gallery_image_titles: z.array(
    z
      .string()
      .min(1, { message: "Gallery image title cannot be empty" })
      .max(100, {
        message: "Gallery image title must be less than 100 characters",
      })
  ),
  is_show_home_page: z.boolean(),
  ending_date: z.string().min(1, { message: "Ending date is required" }),
  status: z.enum(["active", "inactive", "expired"], {
    message: "Please select a status",
  }),
});
export const updateCampaignSchema = z.object({
  titles: z
    .array(
      z
        .string()
        .min(2, "Each title must be at least 2 characters long")
        .max(200, "Each title cannot exceed 200 characters")
        .trim()
    )
    .min(1, "At least one title is required")
    .max(5, "Maximum 5 titles allowed")
    .optional(),
  cover_images: z
    .array(z.string().url("Each cover image must be a valid URL"))
    .min(1, "At least one cover image is required")
    .max(10, "Maximum 10 cover images allowed")
    .optional(),
  gallery_images: z
    .array(z.string().url("Each gallery image must be a valid URL"))
    .max(20, "Maximum 20 gallery images allowed")
    .optional(),
  gallery_image_titles: z
    .array(
      z
        .string()
        .min(1, "Gallery image title cannot be empty")
        .max(100, "Gallery image title cannot exceed 100 characters")
        .trim()
    )
    .max(20, "Maximum 20 gallery image titles allowed")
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
