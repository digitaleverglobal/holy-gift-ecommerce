"use client";

import React, { useState, useCallback } from "react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  useSalesTrendStats,
  useTopProductsStats,
  useOrderSourceValueStats,
  OrderTrendDataPoint,
  SalesTrendDataPoint,
  TopProduct,
} from "../hooks/useTrendStats";
import { formatCurrency } from "@/utils/formatCurrency";

type TrendType = "orders" | "sales" | "products" | "orderSourceValue";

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
    stats: productsStats,
    isLoading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useTopProductsStats();
  const {
    stats: orderSourceValueStats,
    isLoading: orderSourceValueLoading,
    error: orderSourceValueError,
    refetch: refetchOrderSourceValue,
  } = useOrderSourceValueStats();

  // Determine which data to use based on selected trend type
  const stats =
    trendType === "orders"
      ? orderStats
      : trendType === "sales"
      ? salesStats
      : trendType === "products"
      ? productsStats
      : orderSourceValueStats;
  const isLoading =
    trendType === "orders"
      ? orderLoading
      : trendType === "sales"
      ? salesLoading
      : trendType === "products"
      ? productsLoading
      : orderSourceValueLoading;
  const error =
    trendType === "orders"
      ? orderError
      : trendType === "sales"
      ? salesError
      : trendType === "products"
      ? productsError
      : orderSourceValueError;
  const refetch =
    trendType === "orders"
      ? refetchOrders
      : trendType === "sales"
      ? refetchSales
      : trendType === "products"
      ? refetchProducts
      : refetchOrderSourceValue;

  // Transform data for chart
  const chartData = React.useMemo(() => {
    if (trendType === "products") return [];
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
      setActiveFilter("custom"); // Set to custom when using date picker
      // Only refetch if we have both dates or both are cleared
      if ((range?.from && range?.to) || (!range?.from && !range?.to)) {
        refetch(range?.from, range?.to);
      }
    },
    [refetch]
  );

  const handleTrendTypeChange = (newTrendType: TrendType) => {
    setTrendType(newTrendType);
  };

  const handleExport = () => {
    if (trendType === "products") {
      if (!productsStats?.products || productsStats.products.length === 0)
        return;

      const csvContent = [
        ["Product Name", "Total Units", "Total Amount", "Order Count"],
        ...productsStats.products.map((product: TopProduct) => [
          product.name,
          product.totalUnits.toString(),
          product.totalAmount.toString(),
          product.orderCount.toString(),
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

      link.download = `top_products_${dateStr}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      return;
    }

    if (trendType === "orderSourceValue") {
      if (!chartData || chartData.length === 0) return;

      const csvContent = [
        ["Source", "Total Amount", "Order Count"],
        ...chartData.map((item: any) => [
          item.name,
          item.amount.toString(),
          item.orderCount.toString(),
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

      link.download = `order_source_values_${dateStr}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      return;
    }

    if (!chartData || chartData.length === 0) return;

    let csvContent: string;

    if (trendType === "orders") {
      csvContent = [
        ["Date", "Order Count"],
        ...chartData.map((item: any) => [
          format(new Date(item.date), "yyyy-MM-dd"),
          item.count.toString(),
        ]),
      ]
        .map((row) => row.join(","))
        .join("\n");
    } else {
      csvContent = [
        ["Date", "Sales Amount", "Order Count"],
        ...chartData.map((item: any) => [
          format(new Date(item.date), "yyyy-MM-dd"),
          item.amount.toString(),
          item.orderCount.toString(),
        ]),
      ]
        .map((row) => row.join(","))
        .join("\n");
    }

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

    link.download = `${trendType}_trend_${dateStr}.csv`;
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
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          {trendType === "orders"
            ? "Order Trend"
            : trendType === "sales"
            ? "Sales Trend"
            : trendType === "products"
            ? "Top 7 Products"
            : "Order Source Value"}
        </CardTitle>
        <div className="flex items-center gap-2">
          {/* Trend Type Dropdown */}
          <Select value={trendType} onValueChange={handleTrendTypeChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="orders">Order Trend</SelectItem>
              <SelectItem value="sales">Sales Trend</SelectItem>
              <SelectItem value="products">Top 7 Products</SelectItem>
              <SelectItem value="orderSourceValue">
                Order Source Value
              </SelectItem>
            </SelectContent>
          </Select>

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
              isLoading ||
              (trendType === "products"
                ? !productsStats?.products ||
                  productsStats.products.length === 0
                : !chartData || chartData.length === 0)
            }
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
          </Button> */}
        </div>
      </CardHeader>
      <CardContent className="grow">
        <div className="text-xs text-muted-foreground mb-4">
          {trendType === "orders"
            ? "Daily order count trend"
            : trendType === "sales"
            ? "Daily sales amount trend"
            : trendType === "products"
            ? "Top selling products by revenue"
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
        ) : trendType === "products" ? (
          productsStats?.products && productsStats.products.length > 0 ? (
            <div className="space-y-3">
              {productsStats.products.map(
                (product: TopProduct, index: number) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg border"
                  >
                    <div className="flex-shrink-0">
                      <span className="text-sm font-semibold text-gray-600 bg-white px-2 py-1 rounded-full border">
                        #{index + 1}
                      </span>
                    </div>
                    <div className="flex-shrink-0">
                      <Image
                        src={product.image[0]}
                        alt={product.name}
                        width={48}
                        height={48}
                        className="rounded-md object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder.jpg";
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {product.name}
                      </h4>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-xs text-gray-500">
                          Units:{" "}
                          <span className="font-medium">
                            {product.totalUnits}
                          </span>
                        </span>
                        <span className="text-xs text-gray-500">
                          Orders:{" "}
                          <span className="font-medium">
                            {product.orderCount}
                          </span>
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(product.totalAmount)}
                      </p>
                      <p className="text-xs text-gray-500">Revenue</p>
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No products data available for the selected period
            </div>
          )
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
                  dataKey={
                    trendType === "orders"
                      ? "count"
                      : trendType === "orderSourceValue"
                      ? "amount"
                      : "amount"
                  }
                  fill={
                    trendType === "orders"
                      ? "#8b5cf6"
                      : trendType === "orderSourceValue"
                      ? "#06b6d4"
                      : "#10b981"
                  }
                  radius={[4, 4, 0, 0]}
                  name={
                    trendType === "orders"
                      ? "Order Count"
                      : trendType === "orderSourceValue"
                      ? "Order Value"
                      : "Sales Amount"
                  }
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
