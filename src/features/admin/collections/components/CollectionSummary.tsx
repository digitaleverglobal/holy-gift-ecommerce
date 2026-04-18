"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Layers, Package, Eye, Heart } from "lucide-react";
import { CollectionStatsResponse } from "../types/collection.types";
import { use } from "react";

export default function CollectionSummary({
  collectionStatsResponse,
}: {
  collectionStatsResponse: Promise<CollectionStatsResponse>;
}) {
  const statsResposne = use(collectionStatsResponse);
  const stats = statsResposne.data;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="border-l-4 border-l-emerald-500 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950 dark:to-emerald-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Collections
          </CardTitle>
          <Layers className="h-4 w-4 text-emerald-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
            {stats?.total_collections ?? 0}
          </div>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Active Collection
          </CardTitle>
          <Package className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
            {stats?.active_collections ?? 0}
          </div>
          <p className="text-xs text-blue-600 dark:text-blue-400">
            Across all collections
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Inactive Collections
          </CardTitle>
          <Eye className="h-4 w-4 text-purple-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
            {stats?.inactive_collections ?? 0}
          </div>
          <p className="text-xs text-purple-600 dark:text-purple-400">
            Collection views
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-pink-500 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Recent Collections
          </CardTitle>
          <Heart className="h-4 w-4 text-pink-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-pink-700 dark:text-pink-300">
            {stats?.recent_collections ?? 0}
          </div>
          <p className="text-xs text-pink-600 dark:text-pink-400">
            User engagement
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
