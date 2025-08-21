import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import React, { use } from "react";
import { SupportCategorySummaryResponse } from "../../types/supportCategoryTypes";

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
          <CardTitle className="text-sm font-medium text-yellow-600">
            Total Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-600">
            {summary?.total_categories}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-emerald-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-emerald-600 ">
            Active Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-emerald-600">
            {summary?.active_categories}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-red-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-red-600">
            Inactive Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {summary?.inactive_categories}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-blue-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-blue-600">
            Recent Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {summary?.recent_categories}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportCategorySummary;
