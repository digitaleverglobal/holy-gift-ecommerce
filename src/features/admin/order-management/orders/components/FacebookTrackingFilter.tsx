"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Facebook } from "lucide-react";
import { useOrderQueryStore } from "../utils/order-query-store";

/**
 * FacebookTrackingFilter Component
 *
 * Provides filter inputs for Facebook Ad tracking fields:
 * - Ad Account ID
 * - Campaign ID
 * - Ad Set ID
 * - Ad ID
 *
 * These filters allow admins to find orders that came from specific Facebook ads.
 */
export function FacebookTrackingFilter() {
  const { query, setQuery } = useOrderQueryStore();

  const updateFilter = (field: string, value: string) => {
    setQuery({
      [field]: value || undefined,
    });
  };

  const clearAll = () => {
    setQuery({
      fbAdAccountId: undefined,
      fbCampaignId: undefined,
      fbAdsetId: undefined,
      fbAdId: undefined,
    });
  };

  const hasActiveFilters =
    !!query.fbAdAccountId ||
    !!query.fbCampaignId ||
    !!query.fbAdsetId ||
    !!query.fbAdId;

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Facebook className="h-4 w-4 text-blue-600" />
            Facebook Ad Tracking
          </CardTitle>
          {hasActiveFilters && (
            <button
              onClick={clearAll}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              Clear All
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="fb-ad-account" className="text-xs">
            Ad Account ID
          </Label>
          <Input
            id="fb-ad-account"
            placeholder="e.g., 120250027041110614"
            value={query.fbAdAccountId || ""}
            onChange={(e) => updateFilter("fbAdAccountId", e.target.value)}
            className="h-8"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="fb-campaign" className="text-xs">
            Campaign ID
          </Label>
          <Input
            id="fb-campaign"
            placeholder="e.g., 120250027041110614"
            value={query.fbCampaignId || ""}
            onChange={(e) => updateFilter("fbCampaignId", e.target.value)}
            className="h-8"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="fb-adset" className="text-xs">
            Ad Set ID
          </Label>
          <Input
            id="fb-adset"
            placeholder="e.g., 120250027041200614"
            value={query.fbAdsetId || ""}
            onChange={(e) => updateFilter("fbAdsetId", e.target.value)}
            className="h-8"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="fb-ad" className="text-xs">
            Ad ID
          </Label>
          <Input
            id="fb-ad"
            placeholder="e.g., 120250027040920614"
            value={query.fbAdId || ""}
            onChange={(e) => updateFilter("fbAdId", e.target.value)}
            className="h-8"
          />
        </div>
      </CardContent>
    </Card>
  );
}
