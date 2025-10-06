"use client";

import React from "react";
import { StatsCards } from "@/features/admin/dashboard/StatsCard";
import { OrderStatusChart } from "@/features/admin/dashboard/chart/OrderStatusChart";
import { OrderSourceChart } from "@/features/admin/dashboard/chart/OrderSourceChart";
import { OrderTrendChart } from "@/features/admin/dashboard/chart/OrderTrendChart";

const DashboardOverview = () => {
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
      <div className="space-y-6">
        {/* First Row: Order Status and Order Source */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Order Status Percentage Chart */}
          <div className="lg:col-span-3">
            <OrderStatusChart />
          </div>

          {/* Order Source Chart */}
          <div className="lg:col-span-2">
            <OrderSourceChart />
          </div>
        </div>

        {/* Second Row: Order Trend Chart */}
        <div className="grid grid-cols-1 gap-6">
          <OrderTrendChart />
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
