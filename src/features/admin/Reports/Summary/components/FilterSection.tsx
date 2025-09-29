"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// import { DatePickerWithRange } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { DateRange } from "react-day-picker";

export interface FilterState {
  dateFilter: string;
  customDateRange?: DateRange;
  orderDateFilter: string;
}

interface FilterSectionProps {
  onFiltersChange: (filters: FilterState) => void;
}

export function FilterSection({ onFiltersChange }: FilterSectionProps) {
  const [filters, setFilters] = useState<FilterState>({
    dateFilter: "today",
    orderDateFilter: "created",
  });

  const [showDatePicker, setShowDatePicker] = useState(false);

  const dateOptions = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "last7days", label: "Last 7 Days" },
    { value: "lastMonth", label: "Last Month" },
    { value: "thisMonth", label: "This Month" },
    { value: "lastYear", label: "Last Year" },
    { value: "thisYear", label: "This Year" },
    { value: "max", label: "Max" },
    { value: "custom", label: "Custom Date Range" },
  ];

  const handleDateFilterChange = (value: string) => {
    const newFilters = { ...filters, dateFilter: value };
    if (value === "custom") {
      setShowDatePicker(true);
    } else {
      setShowDatePicker(false);
      newFilters.customDateRange = undefined;
    }
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleCustomDateChange = (dateRange: DateRange | undefined) => {
    const newFilters = { ...filters, customDateRange: dateRange };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleOrderDateFilterChange = (value: string) => {
    const newFilters = { ...filters, orderDateFilter: value };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Filter Reports</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Date Filter</label>
            <Select
              value={filters.dateFilter}
              onValueChange={handleDateFilterChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select date range" />
              </SelectTrigger>
              <SelectContent>
                {dateOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Order Date Filter Apply On
            </label>
            <Select
              value={filters.orderDateFilter}
              onValueChange={handleOrderDateFilterChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select order date filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created">Created Date</SelectItem>
                <SelectItem value="courier">Courier Submitted Date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* {showDatePicker && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Custom Date Range</label>
              <DatePickerWithRange
                date={filters.customDateRange}
                onDateChange={handleCustomDateChange}
              />
            </div>
          )} */}
        </div>

        <div className="flex gap-2 pt-2">
          <Button onClick={() => onFiltersChange(filters)}>
            Apply Filters
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const resetFilters: FilterState = {
                dateFilter: "today",
                orderDateFilter: "created",
              };
              setFilters(resetFilters);
              setShowDatePicker(false);
              onFiltersChange(resetFilters);
            }}
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
