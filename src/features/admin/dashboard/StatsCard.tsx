"use client";

import React from "react";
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDashboardStats } from "./hooks/useDashboardStats";
import { DashboardService } from "./services/dashboardService";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  icon,
  trend,
  className,
}) => {
  return (
    <Card
      className={cn("transition-all duration-200 hover:shadow-md", className)}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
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
  const { stats, isLoading, error, refetch } = useDashboardStats();

  // Debug logging
  console.log("Dashboard Stats Debug:", { stats, isLoading, error });

  // Loading state
  if (isLoading) {
    console.log("Dashboard is loading...");
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  // Error state
  if (error) {
    console.log("Dashboard error:", error);
    return (
      <div className="grid grid-cols-1 gap-4 mb-6">
        <StatsError error={error} onRetry={refetch} />
      </div>
    );
  }

  // No data state
  if (!stats) {
    console.log("No stats data available");
    return (
      <div className="grid grid-cols-1 gap-4 mb-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No dashboard data available at the moment.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  console.log("Rendering stats cards with data:", stats);

  try {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4 mb-6">
        <StatCard
          title="Total Revenue"
          value={DashboardService.formatCurrency(stats.totalRevenue.current)}
          description="vs last month"
          icon={<DollarSign className="h-4 w-4" />}
          trend={{
            value: Math.abs(stats.totalRevenue.trend),
            isPositive: DashboardService.getTrendDirection(
              stats.totalRevenue.trend
            ),
          }}
          className="xl:col-span-1 bg-amber-50"
        />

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
          className="xl:col-span-1 bg-emerald-50"
        />

        <StatCard
          title="Total Customers"
          value={DashboardService.formatNumber(stats.totalCustomers.current)}
          description={stats.totalCustomers.description}
          icon={<Users className="h-4 w-4" />}
          className="xl:col-span-1 bg-blue-50"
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
          className="xl:col-span-1 bg-red-50"
        />

        <StatCard
          title="Conversion Rate"
          value={DashboardService.formatPercentage(
            stats.conversionRate.current
          )}
          description={stats.conversionRate.description}
          icon={<Percent className="h-4 w-4" />}
          className="xl:col-span-1 bg-fuchsia-50"
        />

        <StatCard
          title="In Courier"
          value={DashboardService.formatNumber(stats.courierOrders.current)}
          description={stats.courierOrders.description}
          icon={<Truck className="h-4 w-4" />}
          className="xl:col-span-1 bg-orange-50"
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
          className="xl:col-span-1 bg-teal-50"
        />
      </div>
    );
  } catch (error) {
    console.error("Error rendering StatsCards:", error);
    return (
      <div className="grid grid-cols-1 gap-4 mb-6">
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
