"use client";

import { useState, useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Clock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DateRange } from "react-day-picker";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
import { Badge } from "@/components/ui/badge";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import { ActivityLogDataTable } from "./ActivityLogDataTable";
import { ViewActivityLogDialog } from "./ViewActivityLogDialog";
import {
  ActivityLogsResponse,
  EmployeesResponse,
  IEmployeeActivityLog,
} from "../types/employeeActivity.type";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

interface EmployeeActivityLogsPageProps {
  logsData: ActivityLogsResponse;
  employeesData: EmployeesResponse;
}

export function EmployeeActivityLogsPage({
  logsData,
  employeesData,
}: EmployeeActivityLogsPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams.get("search") || "";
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
    return undefined;
  })();

  // State management
  const [viewLog, setViewLog] = useState<IEmployeeActivityLog | null>(null);
  const [searchInput, setSearchInput] = useState(search);
  const [employee, setEmployee] = useState(employeeFilter);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );

  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();

  const logs = logsData.logs;
  const pagination = logsData.pagination;
  const employees = employeesData.users;

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    // Only reset to page 1 if we're not updating the page parameter itself
    if (key !== "page") {
      params.delete("page");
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

    params.delete("page"); // reset pagination
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Sync debounced search with query params
  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch]);

  // Handle filter changes
  const handleEmployeeChange = (value: string) => {
    setEmployee(value);
    updateQuery("admin_id", value);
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

  // Clear all filters
  const clearFilters = () => {
    setSearchInput("");
    setEmployee("all");
    setDateRange(undefined);
    startTransition(() => {
      router.push(window.location.pathname, { scroll: false });
    });
  };

  // Check if any filters are active
  const hasActiveFilters = searchInput || employee !== "all" || dateRange;

  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center space-x-2">
              <span>Employee Activity Logs</span>
            </h1>
            <p className="text-muted-foreground">
              Monitor and track all employee activities across the system.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => router.push("/admin/reports/employee-day-logs")}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Clock className="h-4 w-4" />
              Employee Day Logs
            </Button>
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
            <ActivityLogDataTable
              data={logs}
              onView={setViewLog}
              loading={isPending}
            />
            <Pagination
              pagination={pagination}
              currentPage={pagination.page}
              updateQuery={updateQuery}
            />
          </CardContent>
        </Card>
      </div>

      {/* View Dialog */}

      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY}
      >
        <ViewActivityLogDialog
          log={viewLog}
          open={!!viewLog}
          onOpenChange={(open) => !open && setViewLog(null)}
        />
      </StrictUserPermissionsWrapper>
    </div>
  );
}
