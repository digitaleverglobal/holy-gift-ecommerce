"use client";

import React from "react";
import { Gift, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SpinWinBadgeProps {
  hasSpinReward?: boolean;
  rewardType?: "percentage" | "fixed" | "free_product" | "free_shipping" | null;
  rewardLabel?: string;
  rewardCode?: string;
  campaignName?: string;
  discountAmount?: number;
}

const REWARD_TYPE_LABELS: Record<string, string> = {
  percentage: "Percentage Discount",
  fixed: "Fixed Amount Discount",
  free_product: "Free Product",
  free_shipping: "Free Shipping",
};

/**
 * SpinWinBadge
 *
 * Marks an order that used a Spin & Win reward so an agent can tell at a
 * glance that a discount — or a ৳0 line item — came from a campaign and
 * not from someone editing prices by hand.
 */
export function SpinWinBadge({
  hasSpinReward = false,
  rewardType,
  rewardLabel,
  rewardCode,
  campaignName,
  discountAmount = 0,
}: SpinWinBadgeProps) {
  if (!hasSpinReward) return null;

  const isFreeProduct = rewardType === "free_product";
  const Icon = isFreeProduct ? PackageCheck : Gift;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className="gap-1.5 border-amber-200 bg-amber-50 text-amber-800"
          >
            <Icon className="h-3 w-3" />
            <span className="text-xs font-medium">
              {isFreeProduct ? "SPIN · FREE" : "SPIN & WIN"}
            </span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          <div className="space-y-1 text-xs">
            {campaignName && (
              <div>
                <span className="font-medium">Campaign:</span> {campaignName}
              </div>
            )}
            {rewardLabel && (
              <div>
                <span className="font-medium">Reward:</span> {rewardLabel}
              </div>
            )}
            {rewardType && (
              <div>
                <span className="font-medium">Type:</span>{" "}
                {REWARD_TYPE_LABELS[rewardType] || rewardType}
              </div>
            )}
            {discountAmount > 0 && (
              <div>
                <span className="font-medium">Discount:</span> ৳
                {discountAmount.toLocaleString()}
              </div>
            )}
            {rewardCode && (
              <div className="text-muted-foreground">{rewardCode}</div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
