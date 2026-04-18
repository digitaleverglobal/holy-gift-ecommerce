"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Download,
  PieChart as PieChartIcon,
  MapPin,
  BarChart3,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { useOrderStatusStats } from "@/features/admin/dashboard/hooks/useOrderStatusStats";
import {
  transformStatusDistributionForChart,
  transformDistrictDistributionForChart,
} from "@/features/admin/dashboard/utils/chartDataTransformers";

interface ChartDataWithPercentage {
  [key: string]: any; // Index signature for Recharts compatibility
  name: string;
  value: number;
  color?: string;
  percentage: number;
  totalAmount?: number;
}

type ChartView = "status" | "districts";

const COLORS = [
  "#f59e0b", // amber-500 - pending
  "#10b981", // emerald-500 - confirmed
  "#3b82f6", // blue-500 - processing
  "#8b5cf6", // violet-500 - in_courier
  "#06b6d4", // cyan-500 - delivered
  "#22c55e", // green-500 - completed
  "#ef4444", // red-500 - cancelled
  "#f97316", // orange-500 - returned
  "#fb923c", // orange-400 - partially_returned
  "#fdba74", // orange-300 - pending_return
  "#6b7280", // gray-500 - hold
  "#ec4899", // pink-500 - refunded
];

export const OrderStatusChart: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [chartView, setChartView] = useState<ChartView>("status");

  const { stats, isLoading, error, refetch } = useOrderStatusStats();

  // Transform data for chart and add percentages
  const chartData: ChartDataWithPercentage[] = React.useMemo(() => {
    if (chartView === "status") {
      if (!stats?.statusDistribution) return [];

      const baseData = transformStatusDistributionForChart(
        stats.statusDistribution
      );
      const total = stats.totalOrders;

      return baseData.map((item) => ({
        ...item,
        percentage: total > 0 ? Math.round((item.value / total) * 100) : 0,
      }));
    } else {
      // Districts view
      if (!stats?.districtDistribution) return [];

      const baseData = transformDistrictDistributionForChart(
        stats.districtDistribution
      );
      const total = stats.districtDistribution.reduce(
        (sum, item) => sum + item.count,
        0
      );

      return baseData.map((item) => ({
        ...item,
        percentage: total > 0 ? Math.round((item.value / total) * 100) : 0,
      }));
    }
  }, [stats, chartView]);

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
      ["Status", "Orders", "Percentage"],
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

    link.download = `order_status_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg z-20">
          <p className="font-medium text-gray-900">{data.name}</p>
          <p className="text-sm text-gray-600">Orders: {data.value}</p>
          <p className="text-sm text-gray-600">
            Percentage: {data.percentage}%
          </p>
          {chartView === "districts" && data.totalAmount && (
            <p className="text-sm text-gray-600">
              Total Amount: ৳{data.totalAmount.toLocaleString()}
            </p>
          )}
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
            <PieChartIcon className="h-4 w-4" />
            Order Analytics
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
        <div className="flex items-center gap-4">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            {chartView === "status" ? (
              <PieChartIcon className="h-4 w-4" />
            ) : (
              <BarChart3 className="h-4 w-4" />
            )}
            {chartView === "status"
              ? "Order Status Distribution"
              : "Top 10 Locations"}
          </CardTitle>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle Buttons */}
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <Button
              variant={chartView === "status" ? "default" : "ghost"}
              size="sm"
              onClick={() => setChartView("status")}
              className="h-7 px-2 text-xs"
            >
              <PieChartIcon className="h-3 w-3 " />
              Status
            </Button>
            <Button
              variant={chartView === "districts" ? "default" : "ghost"}
              size="sm"
              onClick={() => setChartView("districts")}
              className="h-7 px-2 text-xs"
            >
              <MapPin className="h-3 w-3 " />
              Locations
            </Button>
          </div>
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
          {chartView === "status"
            ? "Distribution of orders by current status"
            : "Top 10 districts by order count"}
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
        ) : chartData && chartData.length > 0 ? (
          <div className="h-[400px] flex gap-4">
            {/* Legend - Left Side */}
            <div className="flex flex-col gap-2 text-sm w-48 py-4">
              <div className="font-medium mb-2">
                {chartView === "status" ? "Order Status" : "Districts"}
              </div>
              {chartData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor:
                        item.color || COLORS[index % COLORS.length],
                    }}
                  />
                  <span className="text-xs text-muted-foreground flex-1 truncate">
                    {item.name}
                  </span>
                  <span className="text-xs font-medium text-foreground">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Chart - Right Side */}
            <div className="flex-1 relative">
              <ResponsiveContainer width="100%" height="100%">
                {chartView === "status" ? (
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={140}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color || COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                ) : (
                  <BarChart
                    data={chartData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      interval={0}
                      fontSize={12}
                    />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color || COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>

              {/* Center text showing total (only for pie chart) */}
              {chartView === "status" && (
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <div className="text-3xl font-bold">
                      {stats?.totalOrders || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Total Orders
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="h-[400px] flex items-center justify-center text-muted-foreground">
            No data available for the selected period
          </div>
        )}
      </CardContent>
    </Card>
  );
};
