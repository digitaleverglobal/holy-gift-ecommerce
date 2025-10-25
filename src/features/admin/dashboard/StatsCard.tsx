"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Users,
  Target,
  RotateCcw,
  Percent,
  RefreshCw,
  AlertCircle,
  Truck,
  CreditCard,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDashboardStats } from "./hooks/useDashboardStats";
import { DashboardService } from "./services/dashboardService";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  tooltip?: {
    title: string;
    description: string;
    calculation?: string;
  };
  className?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  icon,
  trend,
  tooltip,
  className,
}) => {
  return (
    <Card
      className={cn("transition-all duration-200 hover:shadow-md ", className)}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          {tooltip && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-3 w-3 cursor-pointer text-muted-foreground/60 hover:text-muted-foreground  transition-colors" />
                </TooltipTrigger>
                <TooltipContent
                  className="max-w-80 bg-[#333333] p-3"
                  side="top"
                >
                  <div className="space-y-2">
                    <div className="font-semibold text-sm">{tooltip.title}</div>
                    <div className="text-xs text-gray-100">
                      {tooltip.description}
                    </div>
                    {tooltip.calculation && (
                      <div className="text-xs bg-muted/50 p-2 rounded border-l-2 border-primary">
                        <span className="font-medium">Calculation:</span>
                        <br />
                        {tooltip.calculation}
                      </div>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <div className="h-4 w-4 text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{description}</span>
          {trend && (
            <div
              className={cn(
                "flex items-center gap-1",
                trend.isPositive ? "text-green-600" : "text-red-600"
              )}
            >
              {trend.isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>{Math.abs(trend.value)}%</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Loading skeleton component
const StatCardSkeleton: React.FC = () => (
  <Card className="transition-all duration-200">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
      <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
    </CardHeader>
    <CardContent>
      <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mb-2"></div>
      <div className="h-3 w-32 bg-gray-200 rounded animate-pulse"></div>
    </CardContent>
  </Card>
);

// Error component
const StatsError: React.FC<{ error: string; onRetry: () => void }> = ({
  error,
  onRetry,
}) => (
  <div className="col-span-full">
    <Alert className="border-red-200 bg-red-50">
      <AlertCircle className="h-4 w-4 text-red-600" />
      <AlertDescription className="text-red-800">
        <div className="flex items-center justify-between">
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="ml-4"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Retry
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  </div>
);

export const StatsCards: React.FC = () => {
  // Initialize with last 30 days
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const today = new Date();
    return { from: thirtyDaysAgo, to: today };
  });
  const [activeFilter, setActiveFilter] = useState<string>("month");
  const [hasInitialized, setHasInitialized] = useState(false);
  const { stats, isLoading, error, refetch } = useDashboardStats();

  // Initialize with last 30 days data on component mount - only once
  React.useEffect(() => {
    if (!hasInitialized && dateRange?.from && dateRange?.to) {
      console.log("Initializing dashboard with:", {
        from: dateRange.from,
        to: dateRange.to,
      });
      setHasInitialized(true);
      refetch(dateRange.from, dateRange.to);
    }
  }, [dateRange?.from?.getTime(), dateRange?.to?.getTime(), hasInitialized]); // Use getTime() to avoid reference comparison

  const handleDateRangeChange = useCallback(
    (range: DateRange | undefined) => {
      console.log("Date range changed:", range);
      setDateRange(range);
      setActiveFilter("custom"); // Set to custom when using date picker
      // Only refetch if we have both dates or both are cleared
      if ((range?.from && range?.to) || (!range?.from && !range?.to)) {
        refetch(range?.from, range?.to);
      }
    },
    [] // Remove refetch from dependencies
  );

  const handleQuickFilterChange = useCallback(
    (filterType: string, range?: DateRange) => {
      console.log("Quick filter changed:", filterType, range);
      setActiveFilter(filterType);
      if (filterType === "all") {
        setDateRange(undefined);
        refetch();
      } else if (range) {
        setDateRange(range);
        refetch(range.from, range.to);
      }
    },
    [] // Remove refetch from dependencies
  );

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4 mb-6">
        {/* Date Range Filter Skeleton */}
        <div className="flex justify-between items-center">
          <div className="h-6 w-32 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse"></div>
        </div>

        {/* Stats Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <StatCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-4 mb-6">
        <StatsError error={error} onRetry={() => refetch()} />
      </div>
    );
  }

  // No data state
  if (!stats) {
    return (
      <div className="space-y-4 mb-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No dashboard data available at the moment.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  try {
    return (
      <div className="space-y-4 mb-6">
        {/* Date Range Filter */}
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-900">
            Dashboard Overview
          </h2>
          <DateRangePicker
            defaultValue={dateRange}
            onDateChange={handleDateRangeChange}
            onQuickFilterChange={handleQuickFilterChange}
            activeFilter={activeFilter}
            className="w-auto"
            placeholder="Last 30 days"
          />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Orders"
            value={DashboardService.formatNumber(stats.totalOrders.current)}
            description={`${DashboardService.formatNumber(
              stats.totalOrders.completed || 0
            )} completed`}
            icon={<ShoppingCart className="h-4 w-4" />}
            trend={{
              value: Math.abs(stats.totalOrders.trend),
              isPositive: DashboardService.getTrendDirection(
                stats.totalOrders.trend
              ),
            }}
            tooltip={{
              title: "Total Orders",
              description:
                "The total number of orders placed in the selected period, excluding cancelled orders.",
              calculation: "Count of all orders with status ≠ 'cancelled'",
            }}
            className="bg-gradient-to-tl from-emerald-300/40 to-white"
          />

          <StatCard
            title="Total Sales"
            value={DashboardService.formatCurrency(stats.totalSales.current)}
            description="vs last period"
            icon={<CreditCard className="h-4 w-4" />}
            trend={{
              value: Math.abs(stats.totalSales.trend),
              isPositive: DashboardService.getTrendDirection(
                stats.totalSales.trend
              ),
            }}
            tooltip={{
              title: "Total Sales Amount",
              description:
                "The total monetary value of all orders (including pending, processing, etc.) in the selected period, excluding cancelled orders.",
              calculation:
                "Sum of grand_total for all orders with status ≠ 'cancelled'",
            }}
            className="bg-gradient-to-tl from-blue-300/40 to-white"
          />

          <StatCard
            title="Total Revenue"
            value={DashboardService.formatCurrency(stats.totalRevenue.current)}
            description="completed orders"
            icon={<DollarSign className="h-4 w-4" />}
            trend={{
              value: Math.abs(stats.totalRevenue.trend),
              isPositive: DashboardService.getTrendDirection(
                stats.totalRevenue.trend
              ),
            }}
            tooltip={{
              title: "Total Revenue",
              description:
                "The actual revenue generated from completed orders only. This represents confirmed income from successfully delivered orders.",
              calculation:
                "Sum of grand_total for orders with status = 'completed'",
            }}
            className="bg-gradient-to-tl from-amber-300/40 to-white"
          />

          <StatCard
            title="Total Customers"
            value={DashboardService.formatNumber(stats.totalCustomers.current)}
            description={stats.totalCustomers.description}
            icon={<Users className="h-4 w-4" />}
            tooltip={{
              title: "Total Active Customers",
              description:
                "The total number of customers with active status in the system.",
              calculation: "Count of customers with status = 'active'",
            }}
            className="bg-gradient-to-tl from-purple-300/40 to-white"
          />

          <StatCard
            title="Avg Order Value"
            value={DashboardService.formatCurrency(
              stats.averageOrderValue.current
            )}
            description="per order"
            icon={<Target className="h-4 w-4" />}
            trend={{
              value: Math.abs(stats.averageOrderValue.trend),
              isPositive: DashboardService.getTrendDirection(
                stats.averageOrderValue.trend
              ),
            }}
            tooltip={{
              title: "Average Order Value (AOV)",
              description:
                "The average monetary value per completed order. This helps measure customer purchasing behavior.",
              calculation: "Total revenue ÷ Number of completed orders",
            }}
            className="bg-gradient-to-tl from-red-300/40 to-white"
          />

          <StatCard
            title="Conversion Rate"
            value={DashboardService.formatPercentage(
              stats.conversionRate.current
            )}
            description={stats.conversionRate.description}
            icon={<Percent className="h-4 w-4" />}
            tooltip={{
              title: "Customer Conversion Rate",
              description:
                "The percentage showing how efficiently orders convert to unique customers. Higher values indicate better customer acquisition.",
              calculation: "Unique customers ÷ Total orders × 100%",
            }}
            className="bg-gradient-to-tl from-fuchsia-300/40 to-white"
          />

          <StatCard
            title="In Courier"
            value={DashboardService.formatNumber(stats.courierOrders.current)}
            description={stats.courierOrders.description}
            icon={<Truck className="h-4 w-4" />}
            tooltip={{
              title: "Orders In Courier",
              description:
                "The number of orders currently being delivered by courier services. These are orders out for delivery.",
              calculation: "Count of orders with status = 'in_courier'",
            }}
            className="bg-gradient-to-tl from-violet-300/40 to-white"
          />

          <StatCard
            title="Return Rate"
            value={DashboardService.formatPercentage(stats.returnRate.current)}
            description="returned orders"
            icon={<RotateCcw className="h-4 w-4" />}
            trend={{
              value: Math.abs(stats.returnRate.trend),
              isPositive: !DashboardService.getTrendDirection(
                stats.returnRate.trend
              ), // Inverted because lower return rate is better
            }}
            tooltip={{
              title: "Return Rate",
              description:
                "The percentage of orders that were returned, partially returned, or pending return. Lower values indicate better product satisfaction.",
              calculation:
                "Returned orders ÷ Total orders × 100%\n(includes: returned, partially_returned, pending_return)",
            }}
            className="bg-gradient-to-tl from-rose-300/40 to-white"
          />
        </div>
      </div>
    );
  } catch (error) {
    return (
      <div className="space-y-4 mb-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Error rendering dashboard stats:{" "}
            {error instanceof Error ? error.message : "Unknown error"}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
};
