"use client";

import { Download } from "lucide-react";
import { Label, Pie, PieChart } from "recharts";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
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

export const description = "A dynamic donut chart";

// Base interface for pie chart data
export interface BasePieChartData {
  name: string;
  value: number;
  color?: string;
}

// Generic pie chart props interface
export interface ChartPieDonutProps<
  T extends BasePieChartData = BasePieChartData
> {
  data: T[];
  isLoading?: boolean;
  chartTitle?: string;
  chartDescription?: string;
  chartConfig?: ChartConfig;
  showFooter?: boolean;
  footerText?: string;
  icon?: React.ReactNode;
  centerText?: string;
  enableExport?: boolean;
  enableDateFilter?: boolean;
  onDateRangeChange?: (dateRange: any) => void;
}

const defaultChartConfig = {
  value: {
    label: "Value",
  },
} satisfies ChartConfig;

export function ChartPieDonut<T extends BasePieChartData>({
  data,
  isLoading = false,
  chartTitle = "Pie Chart",
  chartDescription = "",
  chartConfig = defaultChartConfig,
  icon,
  centerText = "Total",
  enableExport = false,
  enableDateFilter = false,
  onDateRangeChange,
}: ChartPieDonutProps<T>) {
  // Transform data to include fill colors
  const chartData = data.map((item, index) => ({
    ...item,
    fill: item.color || `var(--chart-${(index % 5) + 1})`,
  }));

  // Calculate total for percentage display
  const total = data.reduce((acc, curr) => acc + curr.value, 0);

  // Download chart data as CSV
  const downloadAsExcel = React.useCallback(() => {
    if (data.length === 0 || typeof window === "undefined") return;

    // Create CSV content with percentages
    const headers = ["Name", "Value", "Percentage"];
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        [
          row.name,
          row.value,
          `${((row.value / total) * 100).toFixed(1)}%`,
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
      `${chartTitle.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_chart_data.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [data, total, chartTitle]);

  if (isLoading) {
    return (
      <Card className="flex flex-col">
        <CardHeader className="items-center pb-0">
          <div className="flex items-center gap-2">
            {icon}
            <CardTitle>{chartTitle}</CardTitle>
          </div>
          <CardDescription>Loading chart data...</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 pb-0">
          <div className="mx-auto aspect-square max-h-[250px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="items-center pb-0">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            {icon}
            <div className="text-center">
              <CardTitle>{chartTitle}</CardTitle>
              <CardDescription>{chartDescription}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {enableDateFilter && (
              <DateRangePicker
                placeholder="Filter by date"
                onDateChange={onDateRangeChange}
              />
            )}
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
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        {data.length === 0 ? (
          <div className="mx-auto aspect-square max-h-[250px] flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <div className="text-lg mb-2">No data available</div>
              <div className="text-sm">
                No order status data found for the selected period
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Legend */}
            <div className="flex flex-col gap-2 text-sm lg:w-1/3">
              {chartData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="flex-1">
              <ChartContainer
                config={chartConfig}
                className="mx-auto aspect-square max-h-[250px]"
              >
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel />}
                  />
                  <Pie
                    data={chartData as any}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    strokeWidth={2}
                    label={({ value }) => {
                      const numValue = Number(value) || 0;
                      const percentage = ((numValue / total) * 100).toFixed(1);
                      return `${percentage}%`;
                    }}
                    labelLine={false}
                  >
                    <Label
                      content={({ viewBox }) => {
                        if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                          return (
                            <text
                              x={viewBox.cx}
                              y={viewBox.cy}
                              textAnchor="middle"
                              dominantBaseline="middle"
                            >
                              <tspan
                                x={viewBox.cx}
                                y={viewBox.cy}
                                className="fill-foreground text-3xl font-bold"
                              >
                                {total.toLocaleString()}
                              </tspan>
                              <tspan
                                x={viewBox.cx}
                                y={(viewBox.cy || 0) + 24}
                                className="fill-muted-foreground"
                              >
                                {centerText}
                              </tspan>
                            </text>
                          );
                        }
                      }}
                    />
                  </Pie>
                </PieChart>
              </ChartContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
