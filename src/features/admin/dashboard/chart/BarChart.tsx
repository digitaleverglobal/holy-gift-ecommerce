"use client";

import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export const description = "An interactive bar chart";

// Base interface for chart data
export interface BaseChartData {
  date: string;
  formattedDate: string;
  chartTitle?: string;
}

// Generic chart props interface
export interface ChartBarProps<T extends BaseChartData = BaseChartData> {
  data: T[];
  isLoading?: boolean;
  chartTitle?: string;
  chartDescription?: string;
  dataKeys?: string[]; // Keys to display in the chart (e.g., ['orders'], ['sales'], ['orders', 'sales'])
  chartConfig?: ChartConfig;
  yAxisLabel?: string; // Dynamic Y-axis label (e.g., 'Count', 'BDT')
  isShowAxis?: boolean;
  enableExport?: boolean;
}

const defaultChartConfig = {
  views: {
    label: "Page Views",
  },
  orders: {
    label: "Orders",
    color: "var(--chart-1)",
  },
  sales: {
    label: "Sales",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function ChartBar<T extends BaseChartData>({
  data,
  isLoading = false,
  chartTitle = "Chart",
  chartDescription = "",
  dataKeys = [],
  chartConfig = defaultChartConfig,
  yAxisLabel = "Count",
  isShowAxis = false,
  enableExport = false,
}: ChartBarProps<T>) {
  // Dynamically determine available data keys from the first data item
  const availableKeys = React.useMemo(() => {
    if (data.length === 0) return [];
    const firstItem = data[0];
    return Object.keys(firstItem).filter(
      (key) =>
        !["date", "formattedDate", "chartTitle"].includes(key) &&
        typeof (firstItem as any)[key] === "number"
    );
  }, [data]);

  // Use provided dataKeys or fall back to available keys
  const activeDataKeys = dataKeys.length > 0 ? dataKeys : availableKeys;

  const [activeChart, setActiveChart] = React.useState<string>(
    activeDataKeys[0] || "orders"
  );

  // Get chart title from data if available
  const dynamicTitle =
    data.length > 0 && data[0].chartTitle ? data[0].chartTitle : chartTitle;

  const total = React.useMemo(() => {
    const totals: Record<string, number> = {};
    activeDataKeys.forEach((key) => {
      totals[key] = data.reduce(
        (acc, curr) => acc + ((curr as any)[key] || 0),
        0
      );
    });
    return totals;
  }, [data, activeDataKeys]);

  // Download chart data as Excel
  const downloadAsExcel = React.useCallback(() => {
    if (data.length === 0 || typeof window === "undefined") return;

    // Create CSV content
    const headers = [
      "Date",
      ...activeDataKeys.map(
        (key) => chartConfig[key as keyof typeof chartConfig]?.label || key
      ),
    ];
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        [
          row.formattedDate || row.date,
          ...activeDataKeys.map((key) => (row as any)[key] || 0),
        ].join(",")
      ),
    ].join("\n");

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${dynamicTitle.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_chart_data.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [data, activeDataKeys, chartConfig, dynamicTitle]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="flex flex-col items-stretch border-b !p-0 sm:flex-row">
          <div className="flex flex-1 flex-col justify-center gap-1 px-6 pt-4 pb-3 sm:!py-0">
            <CardTitle>{dynamicTitle}</CardTitle>
            <CardDescription>Loading chart data...</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-2 sm:p-6">
          <div className="h-[250px] w-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-stretch sm:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-1 pt-4 pb-3 sm:!py-0">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{dynamicTitle}</CardTitle>
              <CardDescription>{chartDescription}</CardDescription>
            </div>
            {enableExport && (
              <Button
                variant="outline"
                size="sm"
                onClick={downloadAsExcel}
                className="shrink-0"
                disabled={data.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            )}
          </div>
        </div>
        {activeDataKeys.length > 1 && (
          <div className="flex">
            {activeDataKeys.map((key) => {
              const config = chartConfig[key as keyof typeof chartConfig];
              return (
                <button
                  key={key}
                  data-active={activeChart === key}
                  className="data-[active=true]:bg-muted/50 relative z-30 flex flex-1 flex-col justify-center gap-1 border-t px-6 py-4 text-left even:border-l sm:border-t-0 sm:border-l sm:px-8 sm:py-6"
                  onClick={() => setActiveChart(key)}
                >
                  <span className="text-muted-foreground text-xs">
                    {config?.label ||
                      key.charAt(0).toUpperCase() + key.slice(1)}
                  </span>
                  <span className="text-lg leading-none font-bold sm:text-3xl">
                    {total[key]?.toLocaleString() || 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </CardHeader>
      <CardContent className="px-2 sm:p-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <BarChart
            accessibilityLayer
            data={data}
            margin={{
              left: 12,
              right: 12,
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={isShowAxis}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                // Check if it's a date or just a string (like channel name)
                const date = new Date(value);
                if (isNaN(date.getTime())) {
                  // If not a valid date, return the value as is (for channel names)
                  return value;
                }
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                });
              }}
            />
            <YAxis
              tickLine={false}
              axisLine={isShowAxis}
              tickMargin={8}
              label={{
                value: yAxisLabel,
                angle: -90,
                position: "insideLeft",
                style: { textAnchor: "middle" },
              }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  className="w-[150px]"
                  nameKey="views"
                  labelFormatter={(value) => {
                    // Check if it's a date or just a string (like channel name)
                    const date = new Date(value);
                    if (isNaN(date.getTime())) {
                      // If not a valid date, return the value as is
                      return value;
                    }
                    return date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });
                  }}
                />
              }
            />
            <Bar dataKey={activeChart} fill={`var(--color-${activeChart})`} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
