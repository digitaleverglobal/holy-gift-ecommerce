"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, TrendingUp, ToggleLeft } from "lucide-react";
import React, { use } from "react";
import { BrandSummaryResponse } from "../types/brands.types";

const BrandsSummaryCard = ({
  brandsSummaryResponse,
}: {
  brandsSummaryResponse: Promise<BrandSummaryResponse>;
}) => {
  const summary = use(brandsSummaryResponse);
  const summaryData = summary.data;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Brands</CardTitle>
          <Package className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {summaryData.total_brands}
          </div>
          <p className="text-xs text-muted-foreground">All brand entries</p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Brands</CardTitle>
          <TrendingUp className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {summaryData.active_brands}
          </div>
          <p className="text-xs text-muted-foreground">Currently active</p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-red-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Inactive Brands</CardTitle>
          <ToggleLeft className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {summaryData.inactive_brands}
          </div>
          <p className="text-xs text-muted-foreground">Currently inactive</p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Recent Brands</CardTitle>
          <Package className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">
            {summaryData.recent_brands}
          </div>
          <p className="text-xs text-muted-foreground">Added recently</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default BrandsSummaryCard;
