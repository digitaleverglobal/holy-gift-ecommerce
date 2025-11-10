"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrendingUp } from "lucide-react";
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
  useSalesTrendStats,
  useOrderSourceValueStats,
  OrderTrendDataPoint,
  SalesTrendDataPoint,
} from "../hooks/useTrendStats";
import { formatCurrency } from "@/utils/formatCurrency";

type TrendType = "orders" | "sales" | "orderSourceValue";

export const TrendChart: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [trendType, setTrendType] = useState<TrendType>("orders");

  const {
    stats: orderStats,
    isLoading: orderLoading,
    error: orderError,
    refetch: refetchOrders,
  } = useOrderTrendStats();
  const {
    stats: salesStats,
    isLoading: salesLoading,
    error: salesError,
    refetch: refetchSales,
  } = useSalesTrendStats();
  const {
    stats: orderSourceValueStats,
    isLoading: orderSourceValueLoading,
    error: orderSourceValueError,
    refetch: refetchOrderSourceValue,
  } = useOrderSourceValueStats();

  const stats =
    trendType === "orders"
      ? orderStats
      : trendType === "sales"
      ? salesStats
      : orderSourceValueStats;

  const isLoading =
    trendType === "orders"
      ? orderLoading
      : trendType === "sales"
      ? salesLoading
      : orderSourceValueLoading;

  const error =
    trendType === "orders"
      ? orderError
      : trendType === "sales"
      ? salesError
      : orderSourceValueError;

  const refetch =
    trendType === "orders"
      ? refetchOrders
      : trendType === "sales"
      ? refetchSales
      : refetchOrderSourceValue;

  const chartData = React.useMemo(() => {
    if (trendType === "orderSourceValue") {
      if (!orderSourceValueStats?.orderSourceValueDistribution) return [];
      return Object.entries(
        orderSourceValueStats.orderSourceValueDistribution
      ).map(([name, data]) => ({
        name,
        amount: data.amount,
        orderCount: data.orderCount,
      }));
    }
    if (!stats || !("trendData" in stats) || !stats.trendData) return [];

    if (trendType === "orders") {
      const orderStats = stats as any;
      return orderStats.trendData.map((item: OrderTrendDataPoint) => ({
        date: item.date,
        count: item.count,
        formattedDate: format(new Date(item.date), "MMM dd"),
      }));
    } else {
      const salesStats = stats as any;
      return salesStats.trendData.map((item: SalesTrendDataPoint) => ({
        date: item.date,
        amount: item.amount,
        orderCount: item.orderCount,
        formattedDate: format(new Date(item.date), "MMM dd"),
      }));
    }
  }, [stats, trendType, orderSourceValueStats]);

  const handleDateRangeChange = useCallback(
    (range: DateRange | undefined) => {
      setDateRange(range);
      setActiveFilter("custom");
      if ((range?.from && range?.to) || (!range?.from && !range?.to)) {
        refetch(range?.from, range?.to);
      }
    },
    [refetch]
  );

  const handleTrendTypeChange = (newTrendType: TrendType) => {
    setTrendType(newTrendType);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg z-20">
          <p className="font-medium text-gray-900">
            {trendType === "orderSourceValue"
              ? label
              : format(new Date(label), "MMM dd, yyyy")}
          </p>
          {trendType === "orders" ? (
            <p className="text-sm text-gray-600">
              Orders: <span className="font-medium">{data.value}</span>
            </p>
          ) : trendType === "orderSourceValue" ? (
            <>
              <p className="text-sm text-gray-600">
                Amount:{" "}
                <span className="font-medium">
                  {formatCurrency(data.value)}
                </span>
              </p>
              <p className="text-sm text-gray-600">
                Orders:{" "}
                <span className="font-medium">
                  {data.payload?.orderCount || 0}
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-600">
                Sales:{" "}
                <span className="font-medium">
                  {formatCurrency(data.value)}
                </span>
              </p>
              <p className="text-sm text-gray-600">
                Orders:{" "}
                <span className="font-medium">
                  {data.payload?.orderCount || 0}
                </span>
              </p>
            </>
          )}
        </div>
      );
    }
    return null;
  };

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Trend Chart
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
          <TrendingUp className="h-4 w-4" />
          {trendType === "orders"
            ? "Order Trend"
            : trendType === "sales"
            ? "Sales Trend"
            : "Order Source Value"}
        </CardTitle>
        <div className="flex items-center gap-2">
          <Select value={trendType} onValueChange={handleTrendTypeChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="orders">Order Trend</SelectItem>
              <SelectItem value="sales">Sales Trend</SelectItem>
              <SelectItem value="orderSourceValue">
                Order Source Value
              </SelectItem>
            </SelectContent>
          </Select>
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
        </div>
      </CardHeader>
      <CardContent className="grow">
        <div className="text-xs text-muted-foreground mb-4">
          {trendType === "orders"
            ? "Daily order count trend"
            : trendType === "sales"
            ? "Daily sales amount trend"
            : "Order amounts by source channel"}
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
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey={
                    trendType === "orderSourceValue" ? "name" : "formattedDate"
                  }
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
                  dataKey={trendType === "orders" ? "count" : "amount"}
                  fill={
                    trendType === "orders"
                      ? "#8b5cf6"
                      : trendType === "orderSourceValue"
                      ? "#06b6d4"
                      : "#10b981"
                  }
                  radius={[4, 4, 0, 0]}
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
