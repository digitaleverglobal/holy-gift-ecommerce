"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FilterSection } from "./FilterSection";
import { SalesAmountSection } from "./SalesAmountSection";
import { PurchaseSummarySection } from "./PurchaseSummarySection";
import { CourierSummarySection } from "./CourierSummarySection";
import { FailedOrderSummarySection } from "./FailedOrderSummarySection";
import { TotalSummarySection } from "./TotalSummarySection";
import { ReportSummarySkeleton } from "./ReportSummarySkeleton";
import { fetchReportSummary } from "../lib/api/getReportSummaryClient";
import { ReportSummaryResponse } from "../types/report-summary.types";
import { TrendingUpIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

// Initial empty state for loading

interface ReportSummaryPageProps {
  initialData?: ReportSummaryResponse;
}

export default function ReportsSummaryPage({
  initialData,
}: ReportSummaryPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Initialize filter states from query params
  const orderDateFilter = searchParams.get("orderDateFilter") || "created";
  const startDate = searchParams.get("start_date");
  const endDate = searchParams.get("end_date");

  // Validate and initialize date range
  const initialDateRange = (() => {
    if (startDate && endDate) {
      const from = new Date(startDate);
      const to = new Date(endDate);
      // Ensure dates are valid
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }
    // Default to today if no valid dates
    const today = new Date();
    return { from: today, to: today };
  })();

  const [data, setData] = useState<ReportSummaryResponse | null>(
    initialData || null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [hasData, setHasData] = useState(!!initialData);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );
  const [orderFilter, setOrderFilter] = useState(orderDateFilter);

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  const updateQueries = (
    entries: Record<string, string | null | undefined>
  ) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(entries).forEach(([key, value]) => {
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);

    if (!range || !range.from) {
      updateQueries({ start_date: null, end_date: null });
      return;
    }

    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);

    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);

    updateQueries({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });
  };

  const handleOrderDateFilterChange = (value: string) => {
    setOrderFilter(value);
    updateQuery("orderDateFilter", value);
  };

  const handleGenerateReport = async () => {
    if (!dateRange?.from) {
      toast.error("Please select a date range.");
      return;
    }

    setIsLoading(true);

    try {
      const startDate = new Date(dateRange.from);
      startDate.setHours(0, 0, 0, 0);

      const endDate = dateRange.to
        ? new Date(dateRange.to)
        : new Date(dateRange.from);
      endDate.setHours(23, 59, 59, 999);

      const reportData = await fetchReportSummary({
        orderDateFilter: orderFilter,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
      });

      setData(reportData);
      setHasData(true);

      // Update URL with current filters
      updateQueries({
        orderDateFilter: orderFilter,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
      });
    } catch (error) {
      console.error("Error fetching report data:", error);
      toast.error("Failed to fetch report data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    const today = new Date();
    const todayRange = {
      from: today,
      to: today,
    };

    // Reset local state
    setDateRange(todayRange);
    setOrderFilter("created");

    // Reset URL parameters
    const startDate = new Date(today);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(today);
    endDate.setHours(23, 59, 59, 999);

    updateQueries({
      orderDateFilter: "created",
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });

    // Auto-generate today's report
    setIsLoading(true);
    try {
      const reportData = await fetchReportSummary({
        orderDateFilter: "created",
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
      });
      setData(reportData);
      setHasData(true);
      toast.success("Filters reset to today's data");
    } catch (error) {
      console.error("Error fetching report data:", error);
      toast.error("Failed to fetch report data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-load report if we have initial data or URL params
  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setHasData(true);
    } else if (startDate && endDate) {
      handleGenerateReport();
    }
  }, []); // Only run on mount

  return (
    <div className="min-h-screen ">
      <div className=" mx-auto w-full">
        {/* Header */}
        <div className="mb-4">
          <div className="flex items-center gap-3 mb-4">
            <div>
              <h1 className="text-2xl font-medium text-gray-900">
                Report Summary
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Comprehensive overview of your e-commerce performance
              </p>
            </div>
          </div>
        </div>

        {/* Filter Section */}
        <div className="mb-4">
          <FilterSection
            dateRange={dateRange}
            onDateRangeChange={handleDateRangeChange}
            orderDateFilter={orderFilter}
            onOrderDateFilterChange={handleOrderDateFilterChange}
            onGenerateReport={handleGenerateReport}
            onReset={handleReset}
            isLoading={isLoading}
          />
        </div>

        {/* Loading State */}
        {isLoading && <ReportSummarySkeleton />}

        {/* Empty State */}
        {!isLoading && !hasData && (
          <div className="text-center py-16">
            <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <TrendingUpIcon className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Ready to Generate Report
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              Select a date range above and click "Generate Report" to view your
              business analytics.
            </p>
          </div>
        )}

        {/* Report Data */}
        {!isLoading && hasData && data && (
          <div className="space-y-4 animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <SalesAmountSection data={data.salesAmount} />
              <PurchaseSummarySection data={data.purchaseSummary} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CourierSummarySection data={data.courierSummary} />
              <FailedOrderSummarySection data={data.failedOrderSummary} />
            </div>
            <TotalSummarySection data={data.totalSummary} />
          </div>
        )}
      </div>
    </div>
  );
}
