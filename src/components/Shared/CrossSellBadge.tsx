"use client";

import React from "react";
import { ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type SaleType = "normal" | "cs_sell" | "ts_sell";

interface CrossSellBadgeProps {
  hasAdditionalProducts?: boolean;
  saleType?: SaleType;
  additionalProductsAmount?: number;
}

/**
 * CrossSellBadge Component
 *
 * Displays a badge indicating if an order has cross-sell products.
 * Shows the additional products amount in a tooltip when available.
 *
 * @param hasAdditionalProducts - Whether the order has additional products
 * @param saleType - The type of sale (cs_sell for cross-sell, ts_sell for up-sell, normal for regular)
 * @param additionalProductsAmount - The amount of additional products added
 */
export function CrossSellBadge({
  hasAdditionalProducts = false,
  saleType = "normal",
  additionalProductsAmount = 0,
}: CrossSellBadgeProps) {
  // Only show badge for cross-sell orders
  const shouldShowBadge = hasAdditionalProducts || saleType === "cs_sell";

  if (!shouldShowBadge) {
    return null;
  }

  const badgeContent = (
    <Badge variant="outline" className="gap-1.5 bg-green-50 border-green-200 text-green-700">
      <ShoppingBag className="h-3 w-3" />
      <span className="text-xs font-medium">Cross-Sell</span>
    </Badge>
  );

  // Only show tooltip if we have additional products amount
  if (!additionalProductsAmount || additionalProductsAmount <= 0) {
    return badgeContent;
  }

  const tooltipContent = (
    <div className="space-y-1 text-xs">
      <div>
        <span className="font-medium">Additional Products Amount:</span> ৳
        {additionalProductsAmount.toFixed(2)}
      </div>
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
