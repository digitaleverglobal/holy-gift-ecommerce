"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Target } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { useOrderSourceStats } from "@/features/admin/dashboard/hooks/useOrderSourceStats";
import { transformOrderSourceForChart } from "@/features/admin/dashboard/utils/chartDataTransformers";

interface ChartDataWithPercentage {
  [key: string]: any; // Index signature for Recharts compatibility
  name: string;
  value: number;
  color?: string;
  percentage: number;
}

const COLORS = [
  "#8B5CF6", // Purple
  "#06B6D4", // Cyan
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#8B5A2B", // Brown
  "#6366F1", // Indigo
  "#EC4899", // Pink
];

export const OrderSourceChart: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { stats, isLoading, error, refetch } = useOrderSourceStats();

  // Transform data for chart and add percentages
  const chartData: ChartDataWithPercentage[] = React.useMemo(() => {
    if (!stats?.orderSourceDistribution) return [];

    const baseData = transformOrderSourceForChart(
      stats.orderSourceDistribution
    );
    const total = stats.totalOrders;

    return baseData.map((item) => ({
      ...item,
      percentage: total > 0 ? Math.round((item.value / total) * 100) : 0,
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
      ["Source", "Orders", "Percentage"],
      ...chartData.map((item) => [
        item.name,
        item.value.toString(),
        `${item.percentage}%`,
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

    link.download = `order_sources_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900">{data.name}</p>
          <p className="text-sm text-gray-600">Orders: {data.value}</p>
          <p className="text-sm text-gray-600">
            Percentage: {data.percentage}%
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
            <Target className="h-4 w-4" />
            Order Source
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-500 p-4">Error: {error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="grow h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Target className="h-4 w-4" />
          Order Source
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
            disabled={!chartData || chartData.length === 0 || isLoading}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
          </Button> */}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-xs text-muted-foreground mb-4">
          Orders by source channel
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
          <div className="h-[300px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value: string) => (
                    <span className="text-xs text-muted-foreground">
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center text showing total */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {stats?.totalOrders || 0}
                </div>
                <div className="text-xs text-muted-foreground">
                  Total Orders
                </div>
              </div>
            </div>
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
