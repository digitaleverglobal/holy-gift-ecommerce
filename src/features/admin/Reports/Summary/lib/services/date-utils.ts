import {
  startOfDay,
  endOfDay,
} from "date-fns";
import { ReportSummaryFiltersType } from "../../validation/report-summary.validation";

export interface DateRangeResult {
  startDate: Date;
  endDate: Date;
}

export function getDateRange(
  filters: ReportSummaryFiltersType
): DateRangeResult {
  // Always use custom date range from start_date and end_date
  if (filters.start_date && filters.end_date) {
    const startDate = startOfDay(new Date(filters.start_date));
    const endDate = endOfDay(new Date(filters.end_date));
    return { startDate, endDate };
  }

  // Default to today if no dates provided
  const now = new Date();
  const startDate = startOfDay(now);
  const endDate = endOfDay(now);
  return { startDate, endDate };
}

export function getOrderDateFilter(orderDateFilter: "created" | "courier") {
  return orderDateFilter === "created" ? "createdAt" : "courier_submitted_at";
}