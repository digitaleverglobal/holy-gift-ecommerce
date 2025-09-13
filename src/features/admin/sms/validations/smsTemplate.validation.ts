import { z } from "zod";

export const createSmsTemplateSchema = z.object({
  key: z.string().min(1, "Key is required"),
  title: z.string().optional(),
  type: z.string().optional(),
  content: z.string().min(1, "Content is required"),
  enabled: z.boolean(),
});

export const updateSmsTemplateSchema = z.object({
  title: z.string().optional(),
  type: z.string().optional(),
  content: z.string().optional(),
  enabled: z.boolean().optional(),
});

export type CreateSmsTemplateValues = z.infer<typeof createSmsTemplateSchema>;
export type UpdateSmsTemplateValues = z.infer<typeof updateSmsTemplateSchema>;
