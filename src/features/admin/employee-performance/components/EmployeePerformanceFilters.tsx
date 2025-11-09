"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarIcon, Filter, RotateCcw } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";

interface EmployeePerformanceFiltersProps {
  employees: Array<{ _id: string; name: string }>;
}

export function EmployeePerformanceFilters({
  employees,
}: EmployeePerformanceFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get initial values from URL params
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate && endDate) {
      return {
        from: new Date(startDate),
        to: new Date(endDate),
      };
    }
    return undefined;
  });

  const [selectedEmployee, setSelectedEmployee] = useState(
    searchParams.get("employeeId") || "all"
  );

  const [performanceRange, setPerformanceRange] = useState(
    searchParams.get("performanceRange") || "all"
  );

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null | undefined) => {
      const params = new URLSearchParams(searchParams.toString());

      if (!value || value === null || value === undefined || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Reset to page 1 when changing filters
      params.delete("page");

      const newUrl = params.toString()
        ? `/admin/reports/employee-performance?${params.toString()}`
        : "/admin/reports/employee-performance";

      router.push(newUrl, { scroll: false });
    },
    [searchParams, router]
  );

  // Handle date range change
  const handleDateRangeChange = useCallback(
    (range: DateRange | undefined) => {
      setDateRange(range);
      if (range?.from && range?.to) {
        updateQuery("startDate", format(range.from, "yyyy-MM-dd"));
        updateQuery("endDate", format(range.to, "yyyy-MM-dd"));
      } else {
        updateQuery("startDate", null);
        updateQuery("endDate", null);
      }
    },
    [updateQuery]
  );

  // Handle employee change
  const handleEmployeeChange = useCallback(
    (value: string) => {
      setSelectedEmployee(value);
      updateQuery("employeeId", value === "all" ? null : value);
    },
    [updateQuery]
  );

  // Handle performance range change
  const handlePerformanceRangeChange = useCallback(
    (value: string) => {
      setPerformanceRange(value);
      updateQuery("performanceRange", value === "all" ? null : value);
    },
    [updateQuery]
  );

  // Reset all filters
  const handleReset = useCallback(() => {
    setDateRange(undefined);
    setSelectedEmployee("all");
    setPerformanceRange("all");
    router.push("/admin/reports/employee-performance", { scroll: false });
  }, [router]);

  // Count active filters
  const activeFiltersCount =
    (dateRange?.from ? 1 : 0) +
    (selectedEmployee !== "all" ? 1 : 0) +
    (performanceRange !== "all" ? 1 : 0);

  return (
    <Card className="mb-4 gap-0 bg-gradient-to-br from-white via-amber-50 to-amber-100 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold">Filters</h3>
            </div>
            {activeFiltersCount > 0 && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                {activeFiltersCount} active
              </span>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Date Range Filter */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Date Range</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} -{" "}
                        {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={handleDateRangeChange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Employee Filter */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Employee</Label>
            <Select
              value={selectedEmployee}
              onValueChange={handleEmployeeChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {Array.isArray(employees) &&
                  employees.map((employee) => (
                    <SelectItem key={employee._id} value={employee._id}>
                      {employee.name || employee._id}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Performance Range Filter */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Performance Range</Label>
            <Select
              value={performanceRange}
              onValueChange={handlePerformanceRangeChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select performance range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Performance</SelectItem>
                <SelectItem value="0-30">0% - 30%</SelectItem>
                <SelectItem value="31-50">31% - 50%</SelectItem>
                <SelectItem value="51-70">51% - 70%</SelectItem>
                <SelectItem value="71-90">71% - 90%</SelectItem>
                <SelectItem value="91-100">91% - 100%</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Active Filters Display */}
        {activeFiltersCount > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex flex-wrap gap-2">
              {dateRange?.from && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Date Range:</span>
                  <span>
                    {format(dateRange.from, "MMM dd")} -{" "}
                    {dateRange.to ? format(dateRange.to, "MMM dd") : "..."}
                  </span>
                </div>
              )}
              {selectedEmployee !== "all" && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Employee:</span>
                  <span>
                    {Array.isArray(employees)
                      ? employees.find((emp) => emp._id === selectedEmployee)
                          ?.name || "Selected Employee"
                      : "Selected Employee"}
                  </span>
                </div>
              )}
              {performanceRange !== "all" && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Performance:</span>
                  <span>{performanceRange}%</span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
