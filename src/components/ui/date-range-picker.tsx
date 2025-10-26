"use client";

import * as React from "react";
import { Filter } from "lucide-react";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  format,
  subDays,
  subMonths,
  subYears,
  startOfDay,
  endOfDay,
} from "date-fns";

interface DateRangePickerProps {
  className?: string;
  onDateChange?: (range: DateRange | undefined) => void;
  defaultValue?: DateRange;
  placeholder?: string;
  onQuickFilterChange?: (filterType: string, range?: DateRange) => void;
  activeFilter?: string;
}

export function DateRangePicker({
  className,
  onDateChange,
  defaultValue,
  placeholder = "Pick a date range",
  onQuickFilterChange,
  activeFilter = "all",
}: DateRangePickerProps) {
  const [date, setDate] = React.useState<DateRange | undefined>(defaultValue);

  React.useEffect(() => {
    if (onDateChange) {
      onDateChange(date);
    }
  }, [date, onDateChange]);

  // Quick filter functions
  const applyQuickFilter = (filterType: string) => {
    const now = new Date();
    let from: Date;
    let to: Date = endOfDay(now);

    switch (filterType) {
      case "today":
        from = startOfDay(now);
        to = endOfDay(now);
        break;
      case "yesterday":
        const yesterday = subDays(now, 1);
        from = startOfDay(yesterday);
        to = endOfDay(yesterday);
        break;
      case "week":
        from = startOfDay(subDays(now, 7));
        break;
      case "month":
        from = startOfDay(subMonths(now, 1));
        break;
      case "3months":
        from = startOfDay(subMonths(now, 3));
        break;
      case "6months":
        from = startOfDay(subMonths(now, 6));
        break;
      case "year":
        from = startOfDay(subYears(now, 1));
        break;
      default:
        // All time - clear filters
        setDate(undefined);
        if (onQuickFilterChange) {
          onQuickFilterChange(filterType);
        }
        return;
    }

    const newRange = { from, to };
    setDate(newRange);
    if (onQuickFilterChange) {
      onQuickFilterChange(filterType, newRange);
    }
  };

  const handleCustomDateSelect = (newDate: DateRange | undefined) => {
    setDate(newDate);
    if (onQuickFilterChange) {
      onQuickFilterChange("custom", newDate);
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant="outline"
            size="sm"
            className={cn(
              "justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
          >
            <Filter className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, "LLL dd, y")} -{" "}
                  {format(date.to, "LLL dd, y")}
                </>
              ) : (
                format(date.from, "LLL dd, y")
              )
            ) : (
              <span>{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="flex">
            {/* Quick Filter Buttons - Left Side */}
            <div className="p-4 border-r">
              <div className="text-sm font-medium mb-3">Quick Filters</div>
              <div className="flex flex-col gap-2">
                <Button
                  variant={activeFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("all")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  All Time
                </Button>
                <Button
                  variant={activeFilter === "today" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("today")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Today
                </Button>
                <Button
                  variant={activeFilter === "yesterday" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("yesterday")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Yesterday
                </Button>
                <Button
                  variant={activeFilter === "week" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("week")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Last 7 Days
                </Button>
                <Button
                  variant={activeFilter === "month" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("month")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Last Month
                </Button>
                <Button
                  variant={activeFilter === "3months" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("3months")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Last 3 Months
                </Button>
                <Button
                  variant={activeFilter === "6months" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("6months")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Last 6 Months
                </Button>
                <Button
                  variant={activeFilter === "year" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("year")}
                  className="text-xs px-3 py-2 h-8 justify-start"
                >
                  Last Year
                </Button>
              </div>
            </div>

            {/* Calendar - Right Side */}
            <div>
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={handleCustomDateSelect}
                numberOfMonths={2}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
