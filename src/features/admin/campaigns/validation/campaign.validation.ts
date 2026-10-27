import { z } from "zod";

const gallerySectionSchema = z.object({
  title: z
    .string()
    .min(2, "Gallery section title must be at least 2 characters long")
    .max(100, "Gallery section title cannot exceed 100 characters")
    .trim()
    .optional(),
  titles: z
    .array(
      z
        .string()
        .min(2, "Each section title must be at least 2 characters long")
        .max(100, "Each section title cannot exceed 100 characters")
        .trim()
    )
    .min(1, "At least one section title is required")
    .max(5, "Maximum 5 titles per gallery section"),
  images: z
    .array(z.string().url("Each gallery image must be a valid URL"))
    .min(1, "At least one image is required for each gallery section")
    .max(20, "Maximum 20 images per gallery section"),
  image_titles: z
    .array(
      z
        .string()
        .min(1, "Image title cannot be empty")
        .max(100, "Image title cannot exceed 100 characters")
        .trim()
    )
    .default([]),
  button_enabled: z.boolean().optional().default(false),
  button_text: z
    .string()
    .max(50, "Button text cannot exceed 50 characters")
    .optional(),
  button_position: z.enum(["top", "bottom"]).optional().default("bottom"),
});

// Optional gift/bonus product attached to a campaign
export const campaignGiftProductSchema = z.object({
  product_id: z.string().min(1, "Gift product is required"),
  variant_ids: z
    .array(z.string())
    .min(1, "At least one gift variant is required"),
  price: z
    .number()
    .min(0, "Gift product price cannot be negative"),
  required_quantity: z.number().int().min(1).optional(),
  gift_quantity: z.number().int().min(1).optional(),
});

export const createCampaignSchema = z
  .object({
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
    slug: z
      .string()
      .min(3, "Campaign slug must be at least 3 characters long")
      .max(200, "Campaign slug cannot exceed 200 characters")
      .trim()
      .regex(
        /^[a-z0-9-]+$/,
        "Campaign slug can only contain lowercase letters, numbers, and hyphens"
      ),
    cover_content_type: z.enum(["images", "youtube"]).default("images"),
    cover_images: z
      .array(z.string().url("Each cover image must be a valid URL"))
      .max(10, "Maximum 10 cover images allowed")
      .default([]),
    cover_youtube_urls: z
      .array(z.string().url("Each YouTube URL must be a valid URL"))
      .max(10, "Maximum 10 YouTube URLs allowed")
      .default([]),
    gallery_sections: z
      .array(gallerySectionSchema)
      .max(10, "Maximum 10 gallery sections allowed")
      .default([]),
    // Backward compatibility - deprecated
    gallery_images: z
      .array(z.string().url("Each gallery image must be a valid URL"))
      .max(20, "Maximum 20 gallery images allowed")
      .default([]),
    gallery_image_titles: z
      .array(z.string().min(1, "Gallery image title cannot be empty").trim())
      .max(20, "Maximum 20 gallery image titles allowed")
      .default([]),
    regular_price: z
      .number()
      .min(0, "Regular price cannot be negative")
      .positive("Regular price must be greater than 0"),
    offer_price: z.number().min(0, "Offer price cannot be negative").optional(),
    is_show_home_page: z.boolean().default(false),
    ending_date: z.string().refine((date) => new Date(date) > new Date(), {
      message: "Campaign ending date must be in the future",
    }),
    countdown_days: z
      .number()
      .min(0, "Days cannot be negative")
      .max(365, "Days cannot exceed 365")
      .optional(),
    countdown_hours: z
      .number()
      .min(0, "Hours cannot be negative")
      .max(23, "Hours cannot exceed 23")
      .optional(),
    countdown_minutes: z
      .number()
      .min(0, "Minutes cannot be negative")
      .max(59, "Minutes cannot exceed 59")
      .optional(),
    product_variants: z
      .array(z.string())
      .min(1, "At least one product variant is required"),
    gift_product: campaignGiftProductSchema.nullable().optional(),
    status: z.enum(["active", "inactive", "expired"]).default("active"),
  })
  .refine(
    (data) => {
      if (data.cover_content_type === "images") {
        return data.cover_images.length >= 1;
      }
      if (data.cover_content_type === "youtube") {
        return data.cover_youtube_urls.length >= 1;
      }
      return true;
    },
    {
      message:
        "At least one cover image or YouTube URL is required based on the selected cover content type",
      path: ["cover_images", "cover_youtube_urls"],
    }
  )
  .refine(
    (data) => {
      // Only apply this validation if offer_price has a meaningful value (> 0)
      if (
        data.offer_price !== undefined &&
        data.offer_price !== null &&
        data.offer_price > 0
      ) {
        return data.offer_price < data.regular_price;
      }
      return true;
    },
    {
      message: "Offer price must be less than regular price",
      path: ["offer_price"],
    }
  );
// Form validation schema
export const createCampaignFormSchema = z
  .object({
    titles: z
      .array(
        z
          .string()
          .min(3, { message: "Each title must be at least 3 characters" })
      )
      .min(1, { message: "At least one title is required" })
      .max(5, { message: "Maximum 5 titles allowed" }),
    slug: z
      .string()
      .min(3, { message: "Campaign slug must be at least 3 characters" })
      .max(200, { message: "Campaign slug must be less than 200 characters" })
      .regex(/^[a-z0-9-]+$/, {
        message:
          "Campaign slug can only contain lowercase letters, numbers, and hyphens",
      }),
    cover_content_type: z
      .enum(["images", "youtube"], {
        message: "Please select cover content type",
      })
      .optional(),
    gallery_sections: z
      .array(
        z
          .object({
            title: z
              .string()
              .min(2, {
                message: "Gallery section title must be at least 2 characters",
              })
              .optional(),
            titles: z
              .array(
                z
                  .string()
                  .min(2, {
                    message: "Each section title must be at least 2 characters",
                  })
                  .transform((val) => val?.trim())
              )
              .transform((val) => val?.filter((t) => t.length > 0))
              .optional(),
            images: z.array(z.string()).optional(),
            image_titles: z.array(z.string()).optional(),
            button_enabled: z.boolean().optional(),
            button_text: z.string().max(50).optional(),
            button_position: z.enum(["top", "bottom"]).optional(),
          })
          .refine(
            (section) => {
              // If section has titles, they must be valid (non-empty after filter)
              if (section.titles && section.titles.length > 0) {
                return section.titles.every((t) => t.length >= 2);
              }
              // If no titles, that's okay (section is empty/incomplete)
              return true;
            },
            {
              message: "Section titles must be at least 2 characters",
            }
          )
      )
      .optional(),
    // Backward compatibility - deprecated
    gallery_image_titles: z
      .array(
        z
          .string()
          .min(1, { message: "Gallery image title cannot be empty" })
          .max(100, {
            message: "Gallery image title must be less than 100 characters",
          })
      )
      .optional(),
    regular_price: z
      .number()
      .min(0.01, { message: "Regular price must be greater than 0" }),
    offer_price: z
      .number()
      .min(0, { message: "Offer price cannot be negative" })
      .optional(),
    is_show_home_page: z.boolean(),
    ending_date: z
      .string()
      .min(1, { message: "Ending date is required" })
      .refine((date) => new Date(date) > new Date(), {
        message: "Campaign ending date must be in the future",
      }),
    countdown_days: z.number().min(0).max(365).optional(),
    countdown_hours: z.number().min(0).max(23).optional(),
    countdown_minutes: z.number().min(0).max(59).optional(),
    status: z.enum(["active", "inactive", "expired"], {
      message: "Please select a status",
    }),
  })
  .refine(
    (data) => {
      // Only apply this validation if offer_price has a meaningful value (> 0)
      if (
        data.offer_price !== undefined &&
        data.offer_price !== null &&
        data.offer_price > 0
      ) {
        return data.offer_price < data.regular_price;
      }
      return true;
    },
    {
      message: "Offer price must be less than regular price",
      path: ["offer_price"],
    }
  );

// Edit form validation schema
export const editCampaignFormSchema = z
  .object({
    titles: z
      .array(
        z
          .string()
          .min(3, { message: "Each title must be at least 3 characters" })
      )
      .min(1, { message: "At least one title is required" })
      .max(5, { message: "Maximum 5 titles allowed" }),
    cover_content_type: z
      .enum(["images", "youtube"], {
        message: "Please select cover content type",
      })
      .optional(),
    gallery_sections: z
      .array(
        z.object({
          title: z
            .string()
            .min(2, {
              message: "Gallery section title must be at least 2 characters",
            })
            .optional(),
          titles: z
            .array(
              z
                .string()
                .min(2, {
                  message: "Each section title must be at least 2 characters",
                })
                .transform((val) => val?.trim())
            )
            .transform((val) => val?.filter((t) => t.length > 0))
            .optional(),
          images: z.array(z.string()).optional(),
          image_titles: z.array(z.string()).optional(),
          button_enabled: z.boolean().optional(),
          button_text: z.string().max(50).optional(),
          button_position: z.enum(["top", "bottom"]).optional(),
        })
      )
      .optional(),
    // Backward compatibility - deprecated
    gallery_image_titles: z
      .array(
        z.string().min(1, { message: "Gallery image title cannot be empty" })
      )
      .optional(),
    regular_price: z
      .number()
      .min(0.01, { message: "Regular price must be greater than 0" }),
    offer_price: z
      .number()
      .min(0, { message: "Offer price cannot be negative" })
      .optional(),
    is_show_home_page: z.boolean(),
    ending_date: z.string().min(1, { message: "Ending date is required" }),
    countdown_days: z.number().min(0).max(365).optional(),
    countdown_hours: z.number().min(0).max(23).optional(),
    countdown_minutes: z.number().min(0).max(59).optional(),
    status: z.enum(["active", "inactive", "expired"], {
      message: "Please select a status",
    }),
  })
  .refine(
    (data) => {
      // Only apply this validation if offer_price has a meaningful value (> 0)
      if (
        data.offer_price !== undefined &&
        data.offer_price !== null &&
        data.offer_price > 0
      ) {
        return data.offer_price < data.regular_price;
      }
      return true;
    },
    {
      message: "Offer price must be less than regular price",
      path: ["offer_price"],
    }
  );
export const updateCampaignSchema = z
  .object({
    titles: z
      .array(
        z
          .string()
          .min(2, "Each title must be at least 2 characters long")
          .trim()
      )
      .min(1, "At least one title is required")
      .max(5, "Maximum 5 titles allowed")
      .optional(),
    cover_content_type: z.enum(["images", "youtube"]).optional(),
    cover_images: z
      .array(z.string().url("Each cover image must be a valid URL"))
      .max(10, "Maximum 10 cover images allowed")
      .optional(),
    cover_youtube_urls: z
      .array(z.string().url("Each YouTube URL must be a valid URL"))
      .max(10, "Maximum 10 YouTube URLs allowed")
      .optional(),
    gallery_sections: z
      .array(gallerySectionSchema)
      .max(10, "Maximum 10 gallery sections allowed")
      .optional(),
    // Backward compatibility - deprecated
    gallery_images: z
      .array(z.string().url("Each gallery image must be a valid URL"))
      .max(20, "Maximum 20 gallery images allowed")
      .optional(),
    gallery_image_titles: z
      .array(z.string().min(1, "Gallery image title cannot be empty").trim())
      .max(20, "Maximum 20 gallery image titles allowed")
      .optional(),
    regular_price: z
      .number()
      .min(0, "Regular price cannot be negative")
      .positive("Regular price must be greater than 0")
      .optional(),
    offer_price: z.number().min(0, "Offer price cannot be negative").optional(),
    is_show_home_page: z.boolean().optional(),
    ending_date: z
      .string()
      .refine((date) => new Date(date) > new Date(), {
        message: "Campaign ending date must be in the future",
      })
      .optional(),
    countdown_days: z.number().min(0).max(365).optional(),
    countdown_hours: z.number().min(0).max(23).optional(),
    countdown_minutes: z.number().min(0).max(59).optional(),
    product_variants: z
      .array(z.string())
      .min(1, "At least one product variant is required")
      .optional(),
    gift_product: campaignGiftProductSchema.nullable().optional(),
    status: z.enum(["active", "inactive", "expired"]).optional(),
  })
  .refine(
    (data) => {
      // Only apply this validation if offer_price has a meaningful value (> 0)
      if (
        data.offer_price !== undefined &&
        data.offer_price !== null &&
        data.offer_price > 0 &&
        data.regular_price !== undefined
      ) {
        return data.offer_price < data.regular_price;
      }
      return true;
    },
    {
      message: "Offer price must be less than regular price",
      path: ["offer_price"],
    }
  );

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
