import { z } from "zod";

export const orderFormSettingsSchema = z.object({
  show_district: z.boolean(),
  district_required: z.boolean(),
  show_thana: z.boolean(),
  thana_required: z.boolean(),
  show_email: z.boolean(),
  email_required: z.boolean(),
});

export type OrderFormSettingsFormData = z.infer<typeof orderFormSettingsSchema>;
