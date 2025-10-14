import { ReportSummaryResponse } from "../../types/report-summary.types";

export interface ReportSummaryParams {
  orderDateFilter?: string;
  start_date?: string;
  end_date?: string;
}

export async function fetchReportSummary(
  params: ReportSummaryParams = {}
): Promise<ReportSummaryResponse> {
  const searchParams = new URLSearchParams();

  // Add non-empty parameters to the search params
  Object.entries(params).forEach(([key, value]) => {
    if (value && value.trim() !== "") {
      searchParams.append(key, value);
    }
  });

  const response = await fetch(
    `/api/admin/reports/summary?${searchParams.toString()}`
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `HTTP error! status: ${response.status}`
    );
  }

  const data = await response.json();
  return data.data;
}
