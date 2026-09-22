"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, UserCheck, Star, Trophy, Award } from "lucide-react";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { useTopEmployeesStats } from "../hooks/useTopEmployeesStats";
import { TopEmployee } from "../types/dashboard.types";
import { formatCurrency } from "@/utils/formatCurrency";

export const TopEmployeesCard: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { stats, isLoading, error, refetch } = useTopEmployeesStats();

  const handleDateRangeChange = useCallback(
    (range: DateRange | undefined) => {
      setDateRange(range);
      setActiveFilter("custom"); // Set to custom when using date picker
      // Only refetch if we have both dates or both are cleared
      if ((range?.from && range?.to) || (!range?.from && !range?.to)) {
        refetch(range?.from, range?.to);
      }
    },
    [refetch]
  );

  const handleExport = () => {
    if (!stats?.employees || stats.employees.length === 0) return;

    const csvContent = [
      [
        "Rank",
        "Employee Name",
        "Email",
        "Role",
        "Total Orders",
        "Total Amount",
        "Avg Order Value",
        "First Order",
        "Last Order",
      ],
      ...stats.employees.map((employee: TopEmployee, index: number) => [
        (index + 1).toString(),
        employee.employeeName,
        employee.employeeEmail,
        employee.employeeRole,
        employee.totalOrders.toString(),
        employee.totalAmount.toString(),
        employee.avgOrderValue.toString(),
        format(new Date(employee.firstOrderDate), "yyyy-MM-dd"),
        format(new Date(employee.lastOrderDate), "yyyy-MM-dd"),
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    const dateStr =
      dateRange?.from && dateRange?.to
        ? `${format(dateRange.from, "yyyy-MM-dd")}_to_${format(
            dateRange.to,
            "yyyy-MM-dd"
          )}`
        : format(new Date(), "yyyy-MM-dd");

    link.download = `top_employees_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-4 w-4 text-yellow-500" />;
      case 1:
        return <Award className="h-4 w-4 text-gray-400" />;
      case 2:
        return <Star className="h-4 w-4 text-amber-600" />;
      default:
        return (
          <span className="text-sm font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
            #{index + 1}
          </span>
        );
    }
  };

  // Fallback palette for custom role names (created via Role management)
  // that don't match one of the well-known keywords below. Picking a color
  // by hashing the role name keeps each distinct role visually consistent
  // across renders instead of everything falling back to the same gray.
  const ROLE_COLOR_PALETTE = [
    "bg-red-100 text-red-800",
    "bg-blue-100 text-blue-800",
    "bg-green-100 text-green-800",
    "bg-purple-100 text-purple-800",
    "bg-amber-100 text-amber-800",
    "bg-pink-100 text-pink-800",
    "bg-teal-100 text-teal-800",
    "bg-indigo-100 text-indigo-800",
    "bg-orange-100 text-orange-800",
    "bg-cyan-100 text-cyan-800",
  ];

  const getRoleColorFromHash = (role: string) => {
    let hash = 0;
    for (let i = 0; i < role.length; i++) {
      hash = (hash * 31 + role.charCodeAt(i)) >>> 0;
    }
    return ROLE_COLOR_PALETTE[hash % ROLE_COLOR_PALETTE.length];
  };

  const getRoleBadgeColor = (role: string) => {
    // Role names are free-text (e.g. "Sales Executive"), so match on keywords
    const normalized = role?.toLowerCase().replace(/[\s-]+/g, "_") ?? "";

    if (normalized.includes("admin")) return "bg-red-100 text-red-800";
    if (normalized.includes("manager")) return "bg-blue-100 text-blue-800";
    if (normalized.includes("sales")) return "bg-green-100 text-green-800";
    if (normalized.includes("support")) return "bg-purple-100 text-purple-800";
    return getRoleColorFromHash(normalized || "unknown");
  };

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <UserCheck className="h-4 w-4" />
            Top Employees
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-500 p-4">Error: {error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <UserCheck className="h-4 w-4" />
          Top Employees
        </CardTitle>
        <div className="flex items-center gap-2">
          {/* Enhanced Date Range Picker with Quick Filters */}
          <DateRangePicker
            defaultValue={dateRange}
            onDateChange={handleDateRangeChange}
            onQuickFilterChange={(filterType, range) => {
              setActiveFilter(filterType);
              if (filterType === "all") {
                setDateRange(undefined);
                refetch();
              } else if (range) {
                setDateRange(range);
                refetch(range.from, range.to);
              }
            }}
            activeFilter={activeFilter}
            className="w-auto"
            placeholder="Filter by date range"
          />

          {/* Export Button */}
          {/* <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={
              !stats?.employees || stats.employees.length === 0 || isLoading
            }
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
          </Button> */}
        </div>
      </CardHeader>

      <CardContent className="grow flex flex-col justify-between">
        <div>
          <div className="text-xs text-muted-foreground mb-4">
            Top employees by completed orders revenue
            {stats?.period && (
              <div className="mt-1">
                Period: {format(new Date(stats.period.start), "MMM dd, yyyy")} -{" "}
                {format(new Date(stats.period.end), "MMM dd, yyyy")}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="h-[400px] flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : stats?.employees && stats.employees.length > 0 ? (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {stats.employees.map((employee: TopEmployee, index: number) => (
                <div
                  key={employee.employeeId}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-shrink-0">{getRankIcon(index)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {employee.employeeName}
                      </h4>
                      {employee.employeeRole && (
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-medium ${getRoleBadgeColor(
                            employee.employeeRole
                          )}`}
                        >
                          {employee.employeeRole}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs text-gray-500 truncate">
                        {employee.employeeEmail}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-gray-600">
                        Orders:{" "}
                        <span className="font-medium">
                          {employee.totalOrders}
                        </span>
                      </span>
                      <span className="text-xs text-gray-600">
                        Avg:{" "}
                        <span className="font-medium">
                          {formatCurrency(employee.avgOrderValue)}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatCurrency(employee.totalAmount)}
                    </p>
                    <p className="text-xs text-gray-500">Total Revenue</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[400px] flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <UserCheck className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                <p className="text-sm font-medium">
                  No employee data available
                </p>
                <p className="text-xs">
                  No completed orders assigned to employees in this period
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        {stats && stats.employees.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {stats.totalEmployees}
                </p>
                <p className="text-xs text-gray-500">Employees</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {stats.totalOrders}
                </p>
                <p className="text-xs text-gray-500">Total Orders</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {formatCurrency(stats.totalRevenue)}
                </p>
                <p className="text-xs text-gray-500">Total Revenue</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
