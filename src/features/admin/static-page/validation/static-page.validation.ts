import { z } from "zod";

// URL validation regex
const urlRegex =
  /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;

export const createStaticPageSchema = z.object({
  page_title: z
    .string()
    .min(2, "Page title must be at least 2 characters")
    .max(200, "Page title cannot exceed 200 characters")
    .trim(),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .max(100, "Slug cannot exceed 100 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must contain only lowercase letters, numbers, and hyphens"
    )
    .optional(), // Optional as it can be auto-generated
  content: z.string().min(10, "Content must be at least 10 characters").trim(),
  cover_image: z
    .string()
    .url("Please provide a valid image URL")
    .optional()
    .or(z.literal("")), // Allow empty string
  video_url: z
    .string()
    .url("Please provide a valid video URL")
    .optional()
    .or(z.literal("")), // Allow empty string
  is_active: z.boolean().default(true),
});

export const updateStaticPageSchema = z.object({
  page_title: z
    .string()
    .min(2, "Page title must be at least 2 characters")
    .max(200, "Page title cannot exceed 200 characters")
    .trim()
    .optional(),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .max(100, "Slug cannot exceed 100 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must contain only lowercase letters, numbers, and hyphens"
    )
    .optional(),
  content: z
    .string()
    .min(10, "Content must be at least 10 characters")
    .trim()
    .optional(),
  cover_image: z
    .string()
    .url("Please provide a valid image URL")
    .optional()
    .or(z.literal("")), // Allow empty string
  video_url: z
    .string()
    // .url("Please provide a valid video URL")
    .optional()
    .or(z.literal("")), // Allow empty string
  is_active: z.boolean().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
  status: z.enum(["active", "inactive", "all"]).default("all"),
});

export const staticPageIdSchema = z.object({
  id: z.string().min(1, "Static page ID is required"),
});

// Static page status validation
export const staticPageStatusSchema = z.object({
  is_active: z.boolean({
    message: "Status must be a boolean value",
  }),
});

// Bulk operations validation
export const bulkStaticPageUpdateSchema = z.object({
  page_ids: z
    .array(z.string().min(1, "Page ID is required"))
    .min(1, "At least one page ID is required"),
  is_active: z.boolean().optional(),
});

// Template validation for quick page creation
export const templateStaticPageSchema = z.object({
  template: z.enum([
    "about-us",
    "contact",
    "privacy-policy",
    "terms-conditions",
  ]),
  page_title: z.string().optional(), // Override default title
  content: z.string().optional(), // Override default content
});

// Search and filter schema
export const searchStaticPageSchema = z.object({
  query: z.string().min(1, "Search query is required").optional(),
  fields: z
    .array(z.enum(["page_title", "slug", "content"]))
    .default(["page_title", "slug"]),
  status: z.enum(["active", "inactive", "all"]).default("all"),
});

export type CreateStaticPageData = z.infer<typeof createStaticPageSchema>;
export type UpdateStaticPageData = z.infer<typeof updateStaticPageSchema>;
export type PaginationData = z.infer<typeof paginationSchema>;
export type StaticPageIdData = z.infer<typeof staticPageIdSchema>;
export type StaticPageStatusData = z.infer<typeof staticPageStatusSchema>;
export type BulkStaticPageUpdateData = z.infer<
  typeof bulkStaticPageUpdateSchema
>;
export type TemplateStaticPageData = z.infer<typeof templateStaticPageSchema>;
export type SearchStaticPageData = z.infer<typeof searchStaticPageSchema>;
