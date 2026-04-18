"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardHeaderProps {
  onRefresh: () => void;
  isRefreshing?: boolean;
  lastUpdated?: Date | null;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  onRefresh,
  isRefreshing = false,
  lastUpdated,
}) => {
  const formatLastUpdated = (date: Date | null) => {
    if (!date) return "";
    return `Last updated: ${date.toLocaleTimeString()}`;
  };

  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your business metrics and performance
        </p>
        {lastUpdated && (
          <p className="text-xs text-muted-foreground mt-1">
            {formatLastUpdated(lastUpdated)}
          </p>
        )}
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="flex items-center gap-2"
      >
        <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
        Refresh
      </Button>
    </div>
  );
};
