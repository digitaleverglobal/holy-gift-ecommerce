"use client";

import { useState, useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Calendar, Filter, Users } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DateRange } from "react-day-picker";

import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/Shared/Pagination";
import { Badge } from "@/components/ui/badge";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import { EmployeeDayLogsDataTable } from "./EmployeeDayLogsDataTable";
import {
  IEmployeeDayLogResponse,
  IEmployeeDayLogSummary,
} from "../types/employeeDayLog.types";
import { EmployeesResponse } from "../types/employeeActivity.type";

interface EmployeeDayLogsPageProps {
  dayLogsData: IEmployeeDayLogResponse;
  employeesData: EmployeesResponse;
}

export function EmployeeDayLogsPage({
  dayLogsData,
  employeesData,
}: EmployeeDayLogsPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const employeeFilter = searchParams.get("admin_id") || "all";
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
    // Default to today
    const today = new Date();
    return { from: today, to: today };
  })();

  // State management
  const [employee, setEmployee] = useState(employeeFilter);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );

  const [isPending, startTransition] = useTransition();

  const dayLogs = dayLogsData.data || [];
  const pagination = dayLogsData.pagination;
  const employees = employeesData.users;

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page"); // Reset to page 1 on filter change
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

    params.delete("page"); // reset pagination
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Handle filter changes
  const handleEmployeeChange = (value: string) => {
    setEmployee(value);
    updateQuery("admin_id", value);
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);

    if (!range || !range.from) {
      // Default to today if no range selected
      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0));
      const endOfDay = new Date(today.setHours(23, 59, 59, 999));

      updateQueries({
        start_date: startOfDay.toISOString(),
        end_date: endOfDay.toISOString(),
      });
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

  // Clear all filters
  const clearFilters = () => {
    setEmployee("all");
    const today = new Date();
    setDateRange({ from: today, to: today });

    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    startTransition(() => {
      router.push(
        `${
          window.location.pathname
        }?start_date=${startOfDay.toISOString()}&end_date=${endOfDay.toISOString()}`,
        { scroll: false }
      );
    });
  };

  // Check if any filters are active
  const hasActiveFilters =
    employee !== "all" ||
    (dateRange &&
      dateRange.from &&
      dateRange.from.toDateString() !== new Date().toDateString());

  return (
    <div className="mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center space-x-2">
              <span>Employee Day Logs</span>
            </h1>
            <p className="text-muted-foreground">
              Track daily working hours, login/logout sessions, and attendance
              patterns.
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <Select value={employee} onValueChange={handleEmployeeChange}>
                  <SelectTrigger className="w-[250px] cursor-pointer">
                    <SelectValue placeholder="Filter by employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="cursor-pointer">
                      All Employees
                    </SelectItem>
                    {employees.map((emp) => (
                      <SelectItem
                        key={emp._id}
                        value={emp._id}
                        className="cursor-pointer"
                      >
                        <div className="flex items-center space-x-2">
                          <span>{emp.name || emp.email}</span>
                          <Badge variant="outline" className="text-xs">
                            {emp.role}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <DatePickerWithRange
                  date={dateRange}
                  setDate={handleDateRangeChange}
                />
                {hasActiveFilters && (
                  <Button
                    variant="outline"
                    onClick={clearFilters}
                    className="cursor-pointer bg-transparent"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <EmployeeDayLogsDataTable data={dayLogs} loading={isPending} />
            {pagination && (
              <Pagination
                pagination={pagination}
                currentPage={pagination.page}
                updateQuery={updateQuery}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
