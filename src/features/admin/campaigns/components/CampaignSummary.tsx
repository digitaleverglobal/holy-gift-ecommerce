import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Megaphone, ToggleLeft, ToggleRight } from "lucide-react";
import React, { use } from "react";
import { CampaignStats, CampaignStatsResponse } from "../types/campaign.types";

const CampaignSummary = ({
  campaignStatsResponse,
}: {
  campaignStatsResponse: Promise<CampaignStatsResponse>;
}) => {
  const statsResponse = use(campaignStatsResponse);
  const stats = statsResponse.data;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Campaigns</CardTitle>
          <Megaphone className="h-4 w-4 text-purple-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
            {stats.total_campaigns}
          </div>
          <p className="text-xs text-purple-600 dark:text-purple-400">
            {stats.active_campaigns} active
          </p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Active Campaigns
          </CardTitle>
          <ToggleRight className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-700 dark:text-green-300">
            {stats.active_campaigns}
          </div>
          <p className="text-xs text-green-600 dark:text-green-400">
            Currently running
          </p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-l-gray-500 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Inactive Campaigns
          </CardTitle>
          <ToggleLeft className="h-4 w-4 text-gray-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">
            {stats.inactive_campaigns}
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Paused or ended
          </p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Recent</CardTitle>
          <Calendar className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
            {stats.recent_campaigns}
          </div>
          <p className="text-xs text-blue-600 dark:text-blue-400">This month</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CampaignSummary;
