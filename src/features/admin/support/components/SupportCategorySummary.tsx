import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import React, { use } from "react";
import { SupportCategorySummaryResponse } from "../lib/api/support-categories";

const SupportCategorySummary = ({
  supportCategorySummaryResponse,
}: {
  supportCategorySummaryResponse: Promise<SupportCategorySummaryResponse>;
}) => {
  const summaryData = use(supportCategorySummaryResponse);
  const summary = summaryData.data;
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card className="bg-yellow-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary?.total_categories}</div>
        </CardContent>
      </Card>
      <Card className="bg-emerald-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Active Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary?.active_categories}</div>
        </CardContent>
      </Card>
      <Card className="bg-red-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Inactive Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {summary?.inactive_categories}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-blue-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Recent Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary?.recent_categories}</div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportCategorySummary;
