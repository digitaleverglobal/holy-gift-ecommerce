"use client";

import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";

interface DateRangePickerProps {
  dateRange?: DateRange;
  onDateRangeChange: (range: DateRange | undefined) => void;
  onClear?: () => void;
  placeholder?: string;
}

export function DateRangePicker({
  dateRange,
  onDateRangeChange,
  onClear,
  placeholder = "Pick a date range",
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleClear = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    if (onClear) {
      onClear();
    } else {
      onDateRangeChange(undefined);
    }
  };

  const formatDateRange = () => {
    if (!dateRange?.from) {
      return <span className="text-muted-foreground">{placeholder}</span>;
    }

    if (dateRange.to) {
      return (
        <div className="flex items-center gap-2 flex-1">
          <span>
            {format(dateRange.from, "MMM dd, yyyy")} -{" "}
            {format(dateRange.to, "MMM dd, yyyy")}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-4 w-4 p-0 hover:bg-gray-200 ml-auto"
            onClick={handleClear}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      );
    }

    return <span>{format(dateRange.from, "MMM dd, yyyy")}</span>;
  };
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start text-left font-normal"
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {formatDateRange()}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          initialFocus
          mode="range"
          defaultMonth={dateRange?.from}
          selected={dateRange}
          onSelect={onDateRangeChange}
          numberOfMonths={2}
          className="rounded-md border"
        />
        <div className="p-3 border-t flex justify-between">
          <Button variant="outline" size="sm" onClick={handleClear}>
            Clear
          </Button>
          <Button
            size="sm"
            onClick={() => setIsOpen(false)}
            disabled={!dateRange?.from}
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
