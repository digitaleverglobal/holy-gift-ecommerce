import React from "react";
import { RevenueChart } from "@/features/admin/dashboard/RevenueChart";
import { SalesChart } from "@/features/admin/dashboard/SalesChart";
import { StatsCards } from "@/features/admin/dashboard/StatsCard";
import { TopCustomers } from "@/features/admin/dashboard/TopCustomers";
import { TopEmployees } from "@/features/admin/dashboard/TopEmployees";
import { TopProducts } from "@/features/admin/dashboard/TopProducts";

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
      <SalesChart />

      {/* Revenue by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart />

        {/* Quick Actions Card */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-lg border bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
              <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                Quick Actions
              </h3>
              <div className="space-y-2">
                <button className="w-full text-left text-sm text-blue-800 dark:text-blue-200 hover:text-blue-900 dark:hover:text-blue-100 transition-colors">
                  → Add New Product
                </button>
                <button className="w-full text-left text-sm text-blue-800 dark:text-blue-200 hover:text-blue-900 dark:hover:text-blue-100 transition-colors">
                  → Process Orders
                </button>
                <button className="w-full text-left text-sm text-blue-800 dark:text-blue-200 hover:text-blue-900 dark:hover:text-blue-100 transition-colors">
                  → Generate Report
                </button>
              </div>
            </div>

            <div className="p-6 rounded-lg border bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
              <h3 className="font-semibold text-green-900 dark:text-green-100 mb-2">
                Recent Activity
              </h3>
              <div className="space-y-2">
                <p className="text-sm text-green-800 dark:text-green-200">
                  • 12 new orders today
                </p>
                <p className="text-sm text-green-800 dark:text-green-200">
                  • 5 products restocked
                </p>
                <p className="text-sm text-green-800 dark:text-green-200">
                  • 3 customer reviews
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Data Tables Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <TopCustomers />
        <TopEmployees />
        <TopProducts />
      </div>
    </div>
  );
};

export default DashboardOverview;
