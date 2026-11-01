import { z } from "zod";

export const orderBackfillRequestSchema = z.object({
  from: z.string().min(1, "Start date is required"),
  to: z.string().optional(),
});

export type OrderBackfillRequest = z.infer<typeof orderBackfillRequestSchema>;
