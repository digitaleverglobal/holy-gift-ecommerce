"use client";

import React from "react";
import { StatsCards } from "@/features/admin/dashboard/StatsCard";
import { OrderStatusChart } from "@/features/admin/dashboard/chart/OrderStatusChart";
import { OrderSourceChart } from "@/features/admin/dashboard/chart/OrderSourceChart";
import { TrendChart } from "@/features/admin/dashboard/chart/TrendChart";
import { RecentOrdersCard } from "@/features/admin/dashboard/components/RecentOrdersCard";
import { TopCustomersCard } from "@/features/admin/dashboard/components/TopCustomersCard";
import { TopEmployeesCard } from "@/features/admin/dashboard/components/TopEmployeesCard";
import {
  StrictUserPermissionsWrapper,
  UserPermissionsWrapper,
} from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../permission/lib/constants";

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
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.DASHBOARD.DASHBOARD_PROFIT}
      >
        <>
          <StatsCards />
        </>
      </StrictUserPermissionsWrapper>
      {/* Charts Section */}
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.DASHBOARD.DASHBOARD_GRAPH}
      >
        <>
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

            {/* Second Row: Trend Chart and Recent Orders */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Trend Chart (Order/Sales) */}
              <div className="lg:col-span-3">
                <TrendChart />
              </div>

              {/* Recent Orders */}
              <div className="lg:col-span-2">
                <RecentOrdersCard />
              </div>
            </div>

            {/* Third Row: Top customer list and Top employee list */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Customers */}
              <TopCustomersCard />

              {/* Top Employees */}
              <TopEmployeesCard />
            </div>
          </div>
        </>
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default DashboardOverview;
