"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DateRange } from "react-day-picker";
import { BarChart3Icon, FilterIcon, RotateCcwIcon } from "lucide-react";
import { ReportDateRangePicker } from "./DatePickerWithRange";

export interface FilterState {
  customDateRange?: DateRange;
  orderDateFilter: string;
  start_date?: string;
  end_date?: string;
}

interface FilterSectionProps {
  dateRange?: DateRange;
  onDateRangeChange: (range: DateRange | undefined) => void;
  orderDateFilter: string;
  onOrderDateFilterChange: (value: string) => void;
  onGenerateReport: () => void;
  isLoading?: boolean;
}

export function FilterSection({
  dateRange,
  onDateRangeChange,
  orderDateFilter,
  onOrderDateFilterChange,
  onGenerateReport,
  isLoading,
}: FilterSectionProps) {
  const handleReset = () => {
    const today = new Date();
    onDateRangeChange({
      from: today,
      to: today,
    });
    onOrderDateFilterChange("created");
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-50 rounded-lg">
            <BarChart3Icon className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">
              Report Filters
            </h3>
            <p className="text-sm text-gray-500">
              Select date range and order date filter to generate your report.
              Default today data shown.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
              Date Range
            </label>
            <div className="relative">
              <ReportDateRangePicker
                date={dateRange}
                setDate={onDateRangeChange}
                onGenerateReport={onGenerateReport}
                isLoading={isLoading}
                className="w-full"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
              Order Date Filter
            </label>
            <Select
              value={orderDateFilter}
              onValueChange={onOrderDateFilterChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select order date filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created">Order Created Date</SelectItem>
                <SelectItem value="updated">Order Updated Date</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
          <Button
            onClick={onGenerateReport}
            disabled={isLoading || !dateRange}
            className="bg-[#333333] hover:bg-amber-500 text-white px-6 py-2.5 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Generating Report...
              </>
            ) : (
              <>
                <FilterIcon className="h-4 w-4 " />
                Generate Report
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={isLoading}
            className="border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2.5 rounded-lg transition-colors duration-200"
          >
            <RotateCcwIcon className="h-4 w-4 " />
            Reset
          </Button>

          {dateRange && (
            <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
              <span className="font-medium">Selected:</span>{" "}
              {dateRange.from?.toLocaleDateString()}
              {dateRange.to &&
                dateRange.from !== dateRange.to &&
                ` - ${dateRange.to.toLocaleDateString()}`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
