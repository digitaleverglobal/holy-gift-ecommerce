import { z } from "zod";

export const siteSettingsSchema = z.object({
  headerCode: z.string().optional().default(""),
  footerCode: z.string().optional().default(""),
  customCSS: z.string().optional().default(""),
  customJS: z.string().optional().default(""),
  googleAnalytics: z
    .object({
      enabled: z.boolean().default(false),
      trackingId: z.string().optional().default(""),
    })
    .default({ enabled: false, trackingId: "" }),
  googleTagManager: z
    .object({
      enabled: z.boolean().default(false),
      containerId: z.string().optional().default(""),
    })
    .default({ enabled: false, containerId: "" }),
  facebookPixel: z
    .object({
      enabled: z.boolean().default(false),
      pixelId: z.string().optional().default(""),
    })
    .default({ enabled: false, pixelId: "" }),
  tiktokPixel: z
    .object({
      enabled: z.boolean().default(false),
      pixelId: z.string().optional().default(""),
    })
    .default({ enabled: false, pixelId: "" }),
  seo: z
    .object({
      metaTitle: z.string().optional().default(""),
      metaDescription: z.string().optional().default(""),
      keywords: z.string().optional().default(""),
      ogImage: z.string().optional().default(""),
    })
    .default({
      metaTitle: "",
      metaDescription: "",
      keywords: "",
      ogImage: "",
    }),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
