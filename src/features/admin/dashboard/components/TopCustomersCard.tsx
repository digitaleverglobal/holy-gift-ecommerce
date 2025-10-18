"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Users, Crown, Trophy, Award } from "lucide-react";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import {
  useTopCustomersStats,
  TopCustomer,
} from "../hooks/useTopCustomersStats";
import { formatCurrency } from "@/utils/formatCurrency";

export const TopCustomersCard: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { stats, isLoading, error, refetch } = useTopCustomersStats();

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
    if (!stats?.customers || stats.customers.length === 0) return;

    const csvContent = [
      [
        "Rank",
        "Customer Name",
        "Email",
        "Phone",
        "Total Orders",
        "Total Amount",
        "Avg Order Value",
        "First Order",
        "Last Order",
      ],
      ...stats.customers.map((customer: TopCustomer, index: number) => [
        (index + 1).toString(),
        customer.customerName,
        customer.customerEmail,
        customer.customerPhone,
        customer.totalOrders.toString(),
        customer.totalAmount.toString(),
        customer.avgOrderValue.toString(),
        format(new Date(customer.firstOrderDate), "yyyy-MM-dd"),
        format(new Date(customer.lastOrderDate), "yyyy-MM-dd"),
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

    link.download = `top_customers_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Crown className="h-4 w-4 text-yellow-500" />;
      case 1:
        return <Trophy className="h-4 w-4 text-gray-400" />;
      case 2:
        return <Award className="h-4 w-4 text-amber-600" />;
      default:
        return (
          <span className="text-sm font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
            #{index + 1}
          </span>
        );
    }
  };

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Users className="h-4 w-4" />
            Top Customers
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
          <Users className="h-4 w-4" />
          Top Customers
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
              !stats?.customers || stats.customers.length === 0 || isLoading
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
            Top customers by completed orders revenue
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
          ) : stats?.customers && stats.customers.length > 0 ? (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {stats.customers.map((customer: TopCustomer, index: number) => (
                <div
                  key={customer.customerId}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-shrink-0">{getRankIcon(index)}</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900 truncate">
                      {customer.customerName}
                    </h4>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500">
                        {customer.customerEmail}
                      </span>
                      {customer.customerPhone && (
                        <span className="text-xs text-gray-500">
                          {customer.customerPhone}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-xs text-gray-600">
                        Orders:{" "}
                        <span className="font-medium">
                          {customer.totalOrders}
                        </span>
                      </span>
                      <span className="text-xs text-gray-600">
                        Avg:{" "}
                        <span className="font-medium">
                          {formatCurrency(customer.avgOrderValue)}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatCurrency(customer.totalAmount)}
                    </p>
                    <p className="text-xs text-gray-500">Total Revenue</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[400px] flex items-center justify-center text-muted-foreground">
              No customer data available for the selected period
            </div>
          )}
        </div>

        {/* Summary Stats */}
        {stats && stats.customers.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {stats.totalCustomers}
                </p>
                <p className="text-xs text-gray-500">Customers</p>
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
