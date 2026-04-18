"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateRangePicker } from "./date-range-picker";
import { DateRange } from "react-day-picker";
import { timeRanges } from "../../data/customer";

interface TimeRangeFilterProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
}

export function TimeRangeFilter({
  value,
  onChange,
  label,
  dateRange,
  onDateRangeChange,
}: TimeRangeFilterProps) {
  const [showDatePicker, setShowDatePicker] = useState(value === "date_range");

  const handleSelectChange = (newValue: string) => {
    onChange(newValue);
    setShowDatePicker(newValue === "date_range");

    // Clear date range if switching away from date_range
    if (newValue !== "date_range" && onDateRangeChange) {
      onDateRangeChange(undefined);
    }
  };

  const handleDateRangeClear = () => {
    if (onDateRangeChange) {
      onDateRangeChange(undefined);
    }
    // Reset the select value to 'max' and hide the date picker
    onChange("max");
    setShowDatePicker(false);
  };
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <Select value={value} onValueChange={handleSelectChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select time range" />
        </SelectTrigger>
        <SelectContent>
          {timeRanges.map((range) => (
            <SelectItem key={range.value} value={range.value}>
              {range.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showDatePicker && (
        <DateRangePicker
          dateRange={dateRange}
          onDateRangeChange={onDateRangeChange!}
          onClear={handleDateRangeClear}
          placeholder={`Select ${label.toLowerCase()} range`}
        />
      )}
    </div>
  );
}
