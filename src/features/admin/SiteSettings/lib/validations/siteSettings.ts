import { z } from "zod";

export const siteSettingsSchema = z.object({
  googleTagManager: z
    .object({
      enabled: z.boolean().default(false),
      containerId: z.string().optional().default(""),
    })
    .default({ enabled: false, containerId: "" }),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
