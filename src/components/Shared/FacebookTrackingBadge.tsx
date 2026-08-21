"use client";

import React from "react";
import { Facebook } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface FacebookTrackingBadgeProps {
  tracking?: {
    ad_account_id?: string;
    campaign_id?: string;
    adset_id?: string;
    ad_id?: string;
    click_id?: string;
    captured_at?: Date | string;
  } | null;
  showDetails?: boolean;
}

/**
 * FacebookTrackingBadge Component
 *
 * Displays Facebook ad tracking information with visual indicators.
 * Shows which Facebook ad campaign/ad generated the order.
 *
 * @param tracking - Facebook tracking data object
 * @param showDetails - Whether to show full tracking details in tooltip
 */
export function FacebookTrackingBadge({
  tracking,
  showDetails = false,
}: FacebookTrackingBadgeProps) {
  if (!tracking) {
    return (
      <span className="text-muted-foreground text-xs flex items-center gap-1">
        <Facebook className="h-3 w-3 text-gray-400" />
        Not tracked
      </span>
    );
  }

  const hasTrackingData =
    tracking.ad_account_id ||
    tracking.campaign_id ||
    tracking.adset_id ||
    tracking.ad_id ||
    tracking.click_id;

  if (!hasTrackingData) {
    return (
      <span className="text-muted-foreground text-xs flex items-center gap-1">
        <Facebook className="h-3 w-3 text-gray-400" />
        Not tracked
      </span>
    );
  }

  // Format the tracking IDs for display (show last 8 characters)
  const formatId = (id?: string) => {
    if (!id) return "N/A";
    if (id.length <= 8) return id;
    return `...${id.slice(-8)}`;
  };

  const badgeContent = (
    <Badge variant="outline" className="gap-1.5 bg-blue-50 border-blue-200 text-blue-700">
      <Facebook className="h-3 w-3" />
      <span className="text-xs font-medium">
        {tracking.campaign_id ? "Campaign" : "Facebook Ad"}
      </span>
    </Badge>
  );

  if (!showDetails) {
    return badgeContent;
  }

  const tooltipContent = (
    <div className="space-y-1 text-xs">
      {tracking.ad_account_id && (
        <div>
          <span className="font-medium">Ad Account:</span>{" "}
          {formatId(tracking.ad_account_id)}
        </div>
      )}
      {tracking.campaign_id && (
        <div>
          <span className="font-medium">Campaign:</span>{" "}
          {formatId(tracking.campaign_id)}
        </div>
      )}
      {tracking.adset_id && (
        <div>
          <span className="font-medium">Ad Set:</span>{" "}
          {formatId(tracking.adset_id)}
        </div>
      )}
      {tracking.ad_id && (
        <div>
          <span className="font-medium">Ad ID:</span>{" "}
          {formatId(tracking.ad_id)}
        </div>
      )}
      {tracking.click_id && (
        <div>
          <span className="font-medium">Click ID:</span>{" "}
          {tracking.click_id.slice(0, 20)}...
        </div>
      )}
      {tracking.captured_at && (
        <div className="text-muted-foreground pt-1 border-t">
          Captured:{" "}
          {new Date(tracking.captured_at).toLocaleDateString()}{" "}
          {new Date(tracking.captured_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      )}
    </div>
  );

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>{badgeContent}</TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          {tooltipContent}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * FacebookTrackingText Component
 *
 * Simple text-only version of Facebook tracking info
 */
export function FacebookTrackingText({
  tracking,
  showFullIds = false,
}: {
  tracking?: FacebookTrackingBadgeProps["tracking"];
  showFullIds?: boolean;
}) {
  if (!tracking) return <span className="text-xs text-muted-foreground">-</span>;

  const parts: string[] = [];
  if (tracking.campaign_id) {
    parts.push(`Campaign: ${showFullIds ? tracking.campaign_id : tracking.campaign_id.slice(-8)}`);
  }
  if (tracking.ad_account_id) {
    parts.push(`Account: ${showFullIds ? tracking.ad_account_id : tracking.ad_account_id.slice(-8)}`);
  }

  if (parts.length === 0) return <span className="text-xs text-muted-foreground">-</span>;

  return <span className="text-xs">{parts.join(" | ")}</span>;
}
