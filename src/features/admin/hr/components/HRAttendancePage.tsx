"use client";

import { useState, useEffect, useTransition } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Calendar,
  Filter,
  Users,
  Clock,
  UserCheck,
  UserX,
  AlertCircle,
  Download,
} from "lucide-react";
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
import { HRAttendanceDataTable } from "./HRAttendanceDataTable";
import { IAttendanceReportData, IDailyAttendance } from "../types/hr.types";

// Import getAdmins to fetch employees

interface HRAttendancePageProps {
  // If server-side data is passed, use it; otherwise fetch client-side
  initialData?: IAttendanceReportData;
  employeesData?: any;
  selfOnly?: boolean;
}

export function HRAttendancePage({
  initialData,
  employeesData,
  selfOnly = false,
}: HRAttendancePageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const employeeFilter = searchParams.get("admin_id") || "all";
  const reportTypeFilter =
    (searchParams.get("report_type") as "daily" | "weekly" | "monthly") ||
    "daily";
  const startDate = searchParams.get("start_date");
  const endDate = searchParams.get("end_date");
  const page = searchParams.get("page") || "1";

  // Validate and initialize date range
  const initialDateRange = (() => {
    if (startDate && endDate) {
      const from = new Date(startDate);
      const to = new Date(endDate);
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
  const [reportType, setReportType] = useState(reportTypeFilter);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange,
  );
  const [attendanceData, setAttendanceData] =
    useState<IAttendanceReportData | null>(initialData || null);
  const [employees, setEmployees] = useState(employeesData?.users || []);
  const [isLoading, setIsLoading] = useState(!initialData);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Fetch attendance data when filters change
  useEffect(() => {
    const fetchAttendanceData = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams();
        if (employee !== "all") params.set("admin_id", employee);
        if (startDate) params.set("start_date", startDate.slice(0, 10));
        if (endDate) params.set("end_date", endDate.slice(0, 10));
        params.set("report_type", reportType);
        params.set("limit", "50");
        params.set("page", page);
        if (selfOnly) params.set("mine", "true");

        const response = await fetch(
          `/api/admin/hr/attendance?${params.toString()}`,
        );
        const result = await response.json();
        if (result.success) {
          setAttendanceData(result.data);
          setEmployees(result.data.employees || []);
        } else {
          throw new Error(result.error?.message || "Failed to load attendance");
        }
      } catch (error) {
        console.error("Failed to fetch attendance data:", error);
        setLoadError(
          error instanceof Error ? error.message : "Failed to load attendance",
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchAttendanceData();
  }, [employee, startDate, endDate, reportType, page, selfOnly]);

  const attendanceRecords = attendanceData?.data || [];
  const pagination = attendanceData?.pagination;
  const summary = attendanceData?.summary;

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page");
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  const updateQueries = (
    entries: Record<string, string | null | undefined>,
  ) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(entries).forEach(([key, value]) => {
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    params.delete("page");
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Handle filter changes
  const handleEmployeeChange = (value: string) => {
    setEmployee(value);
    updateQuery("admin_id", value);
  };

  const handleReportTypeChange = (value: "daily" | "weekly" | "monthly") => {
    setReportType(value);
    updateQuery("report_type", value);

    // Update date range based on report type
    const now = new Date();
    let newFromDate: Date;
    let newToDate: Date;

    switch (value) {
      case "daily":
        newFromDate = new Date(now.setHours(0, 0, 0, 0));
        newToDate = new Date(newFromDate);
        newToDate.setHours(23, 59, 59, 999);
        break;
      case "weekly":
        const dayOfWeek = now.getDay();
        const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        newFromDate = new Date(now.setDate(diff));
        newFromDate.setHours(0, 0, 0, 0);
        newToDate = new Date(newFromDate);
        newToDate.setDate(newToDate.getDate() + 6);
        newToDate.setHours(23, 59, 59, 999);
        break;
      case "monthly":
        newFromDate = new Date(now.getFullYear(), now.getMonth(), 1);
        newFromDate.setHours(0, 0, 0, 0);
        newToDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        newToDate.setHours(23, 59, 59, 999);
        break;
    }

    setDateRange({ from: newFromDate, to: newToDate });

    const startOfDay = new Date(newFromDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(newToDate.setHours(23, 59, 59, 999));

    updateQueries({
      start_date: format(startOfDay, "yyyy-MM-dd"),
      end_date: format(endOfDay, "yyyy-MM-dd"),
    });
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);

    if (!range || !range.from) {
      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0));
      const endOfDay = new Date(today.setHours(23, 59, 59, 999));

      updateQueries({
        start_date: format(startOfDay, "yyyy-MM-dd"),
        end_date: format(endOfDay, "yyyy-MM-dd"),
      });
      return;
    }

    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);

    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);

    updateQueries({
      start_date: format(startDate, "yyyy-MM-dd"),
      end_date: format(endDate, "yyyy-MM-dd"),
    });
  };

  // Clear all filters
  const clearFilters = () => {
    setEmployee("all");
    setReportType("daily");
    const today = new Date();
    setDateRange({ from: today, to: today });

    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    startTransition(() => {
      router.push(
        `${selfOnly ? "/admin/hr/my-attendance" : "/admin/hr/attendance"}?report_type=daily&start_date=${format(startOfDay, "yyyy-MM-dd")}&end_date=${format(endOfDay, "yyyy-MM-dd")}`,
        { scroll: false },
      );
    });
  };

  const exportCsv = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("export", "csv");
    if (selfOnly) params.set("mine", "true");
    window.location.href = `/api/admin/hr/attendance?${params.toString()}`;
  };

  // Check if any filters are active
  const hasActiveFilters =
    employee !== "all" ||
    reportType !== "daily" ||
    (dateRange &&
      dateRange.from &&
      dateRange.from.toDateString() !== new Date().toDateString());

  return (
    <div className="mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center space-x-2">
            <span>{selfOnly ? "My Attendance" : "Employee Attendance"}</span>
          </h1>
          <p className="text-muted-foreground">
            {selfOnly
              ? "Review your work sessions, breaks, and attendance status."
              : "Review employee attendance, working hours, breaks, and idle time."}
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Employees
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.total_employees}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Present</CardTitle>
              <UserCheck className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {summary.total_present}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Absent</CardTitle>
              <UserX className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {summary.total_absent}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avg Working Hours
              </CardTitle>
              <Clock className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {Math.floor(summary.average_working_minutes / 60)}h{" "}
                {summary.average_working_minutes % 60}m
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              {!selfOnly && (
                <Select value={employee} onValueChange={handleEmployeeChange}>
                  <SelectTrigger className="w-[250px] cursor-pointer">
                    <SelectValue placeholder="Filter by employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="cursor-pointer">
                      All Employees
                    </SelectItem>
                    {employees.map((emp: any) => (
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
              )}

              <Select value={reportType} onValueChange={handleReportTypeChange}>
                <SelectTrigger className="w-[150px] cursor-pointer">
                  <SelectValue placeholder="Report type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily" className="cursor-pointer">
                    Daily
                  </SelectItem>
                  <SelectItem value="weekly" className="cursor-pointer">
                    Weekly
                  </SelectItem>
                  <SelectItem value="monthly" className="cursor-pointer">
                    Monthly
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <DatePickerWithRange
                date={dateRange}
                setDate={handleDateRangeChange}
              />
              <Button variant="outline" onClick={exportCsv}>
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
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
          {loadError && (
            <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4" />
              {loadError}
            </div>
          )}
          <HRAttendanceDataTable
            data={attendanceRecords}
            loading={isLoading || isPending}
          />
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
  );
}
