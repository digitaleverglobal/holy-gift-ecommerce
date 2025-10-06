"use client";

import React from "react";
import { StatsCards } from "@/features/admin/dashboard/StatsCard";
import { ChartPieDonut } from "@/features/admin/dashboard/chart/PieDonutChart";
import { OrderSourceChart } from "@/features/admin/dashboard/chart/OrderSourceChart";
import { useDashboardStats } from "@/features/admin/dashboard/hooks/useDashboardStats";
import { transformStatusDistributionForChart } from "@/features/admin/dashboard/utils/chartDataTransformers";
import { PieChart } from "lucide-react";

const DashboardOverview = () => {
  const { stats, isLoading } = useDashboardStats();

  // Transform status distribution data for the pie chart
  const orderStatusChartData = stats?.statusDistribution
    ? transformStatusDistributionForChart(stats.statusDistribution)
    : [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Analytics Dashboard
        </h1>
        <p className="text-muted-foreground">
          Comprehensive overview of your e-commerce performance and key metrics
        </p>
      </div>

      {/* Stats Cards */}
      <StatsCards />

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Status Percentage Chart */}
        <div className="col-span-2">
          <ChartPieDonut
            data={orderStatusChartData}
            isLoading={isLoading}
            chartTitle="Order Status Percentage"
            chartDescription="Distribution of orders by current status"
            icon={<PieChart className="h-4 w-4" />}
            centerText="Total Orders"
            enableExport={true}
          />
        </div>

        {/* Order Source Chart */}
        <div className="col-span-1">
          <OrderSourceChart />
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
