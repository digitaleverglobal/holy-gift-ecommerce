"use client";

import React from "react";
import { Rocket, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Link from "next/link";

interface BumpOrderBadgeProps {
  isBumpOrder?: boolean;
  parentOrderId?: string | null;
  parentOrderInvoiceId?: string | null;
}

/**
 * BumpOrderBadge Component
 *
 * Displays a badge indicating if an order is a bump order (created from quick order dialog).
 * Shows a link to the parent order when available.
 *
 * @param isBumpOrder - Whether the order is a bump order
 * @param parentOrderId - The ID of the parent order
 * @param parentOrderInvoiceId - The invoice ID of the parent order
 */
export function BumpOrderBadge({
  isBumpOrder = false,
  parentOrderId,
  parentOrderInvoiceId,
}: BumpOrderBadgeProps) {
  // Debug: Log props to see what we're receiving
  console.log("🔍 BumpOrderBadge props:", {
    isBumpOrder,
    parentOrderId,
    parentOrderId_type: typeof parentOrderId,
    parentOrderInvoiceId,
  });

  // Only show badge for bump orders
  if (!isBumpOrder) {
    return null;
  }

  const badgeContent = (
    <Badge
      variant="outline"
      className="gap-1.5 bg-purple-50 border-purple-200 text-purple-700"
    >
      <Rocket className="h-3 w-3" />
      <span className="text-xs font-medium">BUMP</span>
    </Badge>
  );

  // If no parent order info, just show badge
  if (!parentOrderId) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>{badgeContent}</TooltipTrigger>
          <TooltipContent side="right">
            <div className="text-xs">
              <span className="font-medium">Bump Order</span>
              <p className="text-muted-foreground">Quick order from offer product</p>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  const tooltipContent = (
    <div className="space-y-1 text-xs">
      <div>
        <span className="font-medium">Parent Order:</span>{" "}
        {parentOrderInvoiceId || parentOrderId.slice(-6)}
      </div>
      <div className="text-muted-foreground">Click to view parent order</div>
    </div>
  );

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={`/admin/order-management/${parentOrderId}`}
            className="inline-block hover:opacity-80 transition-opacity"
          >
            {badgeContent}
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          {tooltipContent}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
