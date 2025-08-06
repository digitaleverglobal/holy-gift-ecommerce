"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Users,
  Target,
  RotateCcw,
  Percent,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

export const StatsCards: React.FC = () => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
      <StatCard
        title="Total Revenue"
        value={formatCurrency(2450000)}
        description="vs last month"
        icon={<DollarSign className="h-4 w-4" />}
        trend={{ value: 12.5, isPositive: true }}
        className="xl:col-span-1 bg-amber-50"
      />

      <StatCard
        title="Total Orders"
        value={formatNumber(15420)}
        description="vs last month"
        icon={<ShoppingCart className="h-4 w-4" />}
        trend={{ value: 8.2, isPositive: true }}
        className="xl:col-span-1 bg-emerald-50"
      />

      <StatCard
        title="Total Customers"
        value={formatNumber(8950)}
        description="active customers"
        icon={<Users className="h-4 w-4" />}
        trend={{ value: 15.3, isPositive: true }}
        className="xl:col-span-1 bg-blue-50"
      />

      <StatCard
        title="Avg Order Value"
        value={formatCurrency(158.95)}
        description="per order"
        icon={<Target className="h-4 w-4" />}
        trend={{ value: 3.1, isPositive: true }}
        className="xl:col-span-1 bg-red-50"
      />

      <StatCard
        title="Conversion Rate"
        value="3.2%"
        description="visitors to customers"
        icon={<Percent className="h-4 w-4" />}
        trend={{ value: 0.5, isPositive: true }}
        className="xl:col-span-1 bg-fuchsia-50"
      />

      <StatCard
        title="Return Rate"
        value="2.1%"
        description="returned orders"
        icon={<RotateCcw className="h-4 w-4" />}
        trend={{ value: 0.3, isPositive: false }}
        className="xl:col-span-1 bg-teal-50"
      />
    </div>
  );
};
