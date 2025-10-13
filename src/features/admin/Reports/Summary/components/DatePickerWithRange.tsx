"use client";

import { CalendarIcon, FilterIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subMonths,
  startOfWeek,
  endOfWeek,
  subDays,
} from "date-fns";
import { useState } from "react";

interface DatePickerWithRangeProps {
  date: DateRange | undefined;
  setDate: (date: DateRange | undefined) => void;
  className?: string;
  buttonClassName?: string;
  onGenerateReport?: () => void;
  isLoading?: boolean;
}

export function ReportDateRangePicker({
  className,
  date,
  setDate,
  buttonClassName,
  onGenerateReport,
  isLoading,
}: DatePickerWithRangeProps) {
  const today = new Date();
  const [open, setOpen] = useState(false);

  const presets = [
    {
      label: "Today",
      value: {
        from: today,
        to: today,
      },
    },
    {
      label: "Yesterday",
      value: {
        from: subDays(today, 1),
        to: subDays(today, 1),
      },
    },
    {
      label: "This Week",
      value: {
        from: startOfWeek(today, { weekStartsOn: 1 }), // Monday as start of week
        to: endOfWeek(today, { weekStartsOn: 1 }),
      },
    },
    {
      label: "This Month",
      value: {
        from: startOfMonth(today),
        to: endOfMonth(today),
      },
    },
    {
      label: "Last Month",
      value: {
        from: startOfMonth(subMonths(today, 1)),
        to: endOfMonth(subMonths(today, 1)),
      },
    },
    {
      label: "This Year",
      value: {
        from: startOfYear(today),
        to: endOfYear(today),
      },
    },
    {
      label: "Last Year",
      value: {
        from: startOfYear(subDays(startOfYear(today), 1)),
        to: endOfYear(subDays(endOfYear(today), 1)),
      },
    },
  ];

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal cursor-pointer",
              !date && "text-muted-foreground",
              buttonClassName
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {date.from.toLocaleDateString()} -{" "}
                  {date.to.toLocaleDateString()}
                </>
              ) : (
                date.from.toLocaleDateString()
              )
            ) : (
              <span>Pick a date range</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 mr-10" align="start">
          <div className="flex w-2xl">
            <div className="border-r p-3 space-y-2">
              <div className="text-sm font-medium mb-2">Quick Select</div>
              {presets.map((preset) => (
                <Button
                  key={preset.label}
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start cursor-pointer text-left"
                  onClick={() => setDate(preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            <div>
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
              />
            </div>
          </div>
          {date && (
            <div className="p-3 border-t flex gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDate(undefined)}
                className="w-1/6 px-4 cursor-pointer bg-red-500 text-white"
              >
                Clear
              </Button>
              <Button
                onClick={() => {
                  onGenerateReport?.();
                  setOpen(false);
                }}
                className="bg-[#333333] hover:bg-[#333333]/70 text-white  px-4 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading || !date}
                size="sm"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin " />
                    Generating Report...
                  </>
                ) : (
                  <>
                    <FilterIcon className="h-4 w-4 " />
                    Generate Report
                  </>
                )}
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
