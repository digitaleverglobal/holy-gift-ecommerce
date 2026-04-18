"use client";

import { CalendarIcon } from "lucide-react";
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

interface DatePickerWithRangeProps {
  date: DateRange | undefined;
  setDate: (date: DateRange | undefined) => void;
  className?: string;
}

export function DatePickerWithRange({
  className,
  date,
  setDate,
}: DatePickerWithRangeProps) {
  const today = new Date();
  // Set today's end time to prevent selecting future dates
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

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
      label: "Last 7 days",
      value: {
        from: subDays(today, 7),
        to: today,
      },
    },
    {
      label: "Last 14 days",
      value: {
        from: subDays(today, 14),
        to: today,
      },
    },
    {
      label: "Last 30 days",
      value: {
        from: subDays(today, 30),
        to: today,
      },
    },
    {
      label: "This Week",
      value: {
        from: startOfWeek(today, { weekStartsOn: 1 }), // Monday as start of week
        to:
          endOfWeek(today, { weekStartsOn: 1 }) > todayEnd
            ? today
            : endOfWeek(today, { weekStartsOn: 1 }),
      },
    },
    {
      label: "This Month",
      value: {
        from: startOfMonth(today),
        to: endOfMonth(today) > todayEnd ? today : endOfMonth(today),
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
        to: endOfYear(today) > todayEnd ? today : endOfYear(today),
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
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal cursor-pointer text-sm",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
            <span className="truncate">
              {date?.from ? (
                date.to ? (
                  <>
                    {date.from.toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}{" "}
                    -{" "}
                    {date.to.toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </>
                ) : (
                  date.from.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })
                )
              ) : (
                "Pick a date range"
              )}
            </span>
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
                disabled={(date) => date > today}
              />
            </div>
          </div>
          {date && (
            <div className="p-3 border-t">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDate(undefined)}
                className="w-1/6 px-4 cursor-pointer bg-red-500 text-white mx-auto"
              >
                Clear
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
