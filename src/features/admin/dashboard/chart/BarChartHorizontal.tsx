"use client";

import { Download, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export const description = "A dynamic horizontal bar chart";

// Base interface for horizontal bar chart data
export interface BaseHorizontalBarData {
  name: string;
  value: number;
  color?: string;
}

// Generic horizontal bar chart props interface
export interface ChartBarHorizontalProps<
  T extends BaseHorizontalBarData = BaseHorizontalBarData
> {
  data: T[];
  isLoading?: boolean;
  chartTitle?: string;
  chartDescription?: string;
  chartConfig?: ChartConfig;
  showFooter?: boolean;
  footerText?: string;
  icon?: React.ReactNode;
  dataKey?: string; // Key for the value field (e.g., 'value', 'avgHours', 'count')
  nameKey?: string; // Key for the name field (e.g., 'name', 'stage', 'status')
  valueFormatter?: (value: number) => string; // Custom formatter for values
  nameFormatter?: (value: string) => string; // Custom formatter for names
  enableExport?: boolean;
}

const defaultChartConfig = {
  value: {
    label: "Value",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export function ChartBarHorizontal<T extends BaseHorizontalBarData>({
  data,
  isLoading = false,
  chartTitle = "Horizontal Bar Chart",
  chartDescription = "",
  chartConfig = defaultChartConfig,
  showFooter = false,
  footerText,
  icon,
  dataKey = "value",
  nameKey = "name",
  valueFormatter,
  nameFormatter,
  enableExport = false,
}: ChartBarHorizontalProps<T>) {
  // Transform data to include fill colors
  const chartData = data.map((item, index) => ({
    ...item,
    fill: item.color || `var(--chart-${(index % 5) + 1})`,
  }));

  // Download chart data as CSV
  const downloadAsExcel = React.useCallback(() => {
    if (data.length === 0 || typeof window === "undefined") return;

    // Create CSV content
    const headers = [
      nameKey.charAt(0).toUpperCase() + nameKey.slice(1),
      dataKey.charAt(0).toUpperCase() + dataKey.slice(1),
    ];
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        [
          nameFormatter
            ? nameFormatter((row as any)[nameKey])
            : (row as any)[nameKey],
          valueFormatter
            ? valueFormatter((row as any)[dataKey])
            : (row as any)[dataKey],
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
  }, [data, nameKey, dataKey, nameFormatter, valueFormatter, chartTitle]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {icon}
            <CardTitle>{chartTitle}</CardTitle>
          </div>
          <CardDescription>Loading chart data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[250px] w-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <div>
              <CardTitle>{chartTitle}</CardTitle>
              <CardDescription>{chartDescription}</CardDescription>
            </div>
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
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <BarChart
            accessibilityLayer
            data={chartData}
            layout="vertical"
            margin={{
              left: 10,
              right: 12,
              top: 12,
              bottom: 12,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              dataKey={dataKey}
              axisLine={true}
              tickLine={false}
              tickMargin={8}
              fontSize={12}
            />
            <YAxis
              dataKey={nameKey}
              type="category"
              tickLine={false}
              tickMargin={5}
              axisLine={true}
              width={70}
              fontSize={12}
              tickFormatter={nameFormatter || ((value) => value)}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Bar
              dataKey={dataKey}
              fill="var(--color-value)"
              radius={[0, 4, 4, 0]}
              maxBarSize={30}
              label={{
                position: "center",
                formatter: valueFormatter
                  ? (value: any) => valueFormatter(Number(value) || 0)
                  : (value: any) => (Number(value) || 0).toString(),
                fill: "white",
                fontSize: 12,
                fontWeight: "bold",
              }}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
      {showFooter && (
        <CardFooter className="flex-col items-center gap-2 text-sm justify-center">
          <div className="flex gap-2 leading-none font-medium">
            {footerText}
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="text-muted-foreground leading-none">
            {chartDescription}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}
