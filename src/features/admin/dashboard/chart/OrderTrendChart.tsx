"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, TrendingUp } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import {
  useOrderTrendStats,
  OrderTrendDataPoint,
} from "../hooks/useOrderTrendStats";

interface TrendDataPoint extends OrderTrendDataPoint {
  formattedDate: string;
}

export const OrderTrendChart: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { stats, isLoading, error, refetch } = useOrderTrendStats();

  // Transform data for chart
  const chartData: TrendDataPoint[] = React.useMemo(() => {
    if (!stats?.trendData) return [];

    return stats.trendData.map((item: OrderTrendDataPoint) => ({
      date: item.date,
      count: item.count,
      formattedDate: format(new Date(item.date), "MMM dd"),
    }));
  }, [stats]);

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
    if (!chartData || chartData.length === 0) return;

    const csvContent = [
      ["Date", "Order Count"],
      ...chartData.map((item) => [
        format(new Date(item.date), "yyyy-MM-dd"),
        item.count.toString(),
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

    link.download = `order_trend_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg z-20">
          <p className="font-medium text-gray-900">
            {format(new Date(label), "MMM dd, yyyy")}
          </p>
          <p className="text-sm text-gray-600">
            Orders: <span className="font-medium">{data.value}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  if (error) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Order Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-500 p-4">Error: {error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          Order Trend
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
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={!chartData || chartData.length === 0 || isLoading}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-xs text-muted-foreground mb-4">
          Daily order count trend
          {stats?.period && (
            <div className="mt-1">
              Period: {format(new Date(stats.period.start), "MMM dd, yyyy")} -{" "}
              {format(new Date(stats.period.end), "MMM dd, yyyy")}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : chartData && chartData.length > 0 ? (
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{
                  top: 20,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="formattedDate"
                  tick={{ fontSize: 12 }}
                  tickLine={{ stroke: "#e0e0e0" }}
                  axisLine={{ stroke: "#e0e0e0" }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={{ stroke: "#e0e0e0" }}
                  axisLine={{ stroke: "#e0e0e0" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="count"
                  fill="#8b5cf6"
                  radius={[4, 4, 0, 0]}
                  name="Order Count"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            No data available for the selected period
          </div>
        )}
      </CardContent>
    </Card>
  );
};
