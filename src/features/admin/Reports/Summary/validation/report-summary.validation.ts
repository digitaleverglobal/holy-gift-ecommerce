import { z } from "zod";

export const reportSummaryFiltersSchema = z.object({
  orderDateFilter: z.enum(["created", "steadfast"]).default("created"),

  start_date: z
    .string()
    .optional()
    .refine((val) => {
      if (!val) return true;
      return !isNaN(Date.parse(val));
    }, "Invalid start date format"),

  end_date: z
    .string()
    .optional()
    .refine((val) => {
      if (!val) return true;
      return !isNaN(Date.parse(val));
    }, "Invalid end date format"),
});

export type ReportSummaryFiltersType = z.infer<
  typeof reportSummaryFiltersSchema
>;
