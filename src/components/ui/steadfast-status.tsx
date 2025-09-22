import React from "react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  SteadfastStatus,
  formatSteadfastStatus,
  getSteadfastStatusConfig,
  formatSteadfastStatusWithIcon,
  getSteadfastStatusProgress,
  isSteadfastApprovalPending,
  isSteadfastCompleted,
  isSteadfastCancelled,
  isSteadfastUnknown,
  mapSteadfastToOrderStatus,
  getSteadfastStatusesByCategory,
} from "@/utils/orderStatusFormatter";

interface SteadfastStatusBadgeProps {
  status: SteadfastStatus;
  variant?: "default" | "detailed" | "minimal" | "progress";
  showIcon?: boolean;
  showProgress?: boolean;
  className?: string;
}

/**
 * Steadfast Status Badge Component
 * Displays Steadfast courier status with proper styling
 */
export function SteadfastStatusBadge({
  status,
  variant = "default",
  showIcon = true,
  showProgress = false,
  className,
}: SteadfastStatusBadgeProps) {
  const config = getSteadfastStatusConfig(status);
  const progress = getSteadfastStatusProgress(status);

  // Minimal variant - just text
  if (variant === "minimal") {
    return (
      <span className={cn("text-sm font-medium", className)}>
        {showIcon && <span className="mr-1">{config.icon}</span>}
        {config.label}
      </span>
    );
  }

  // Progress variant - with progress bar
  if (variant === "progress") {
    return (
      <div className={cn("space-y-2", className)}>
        <div className="flex items-center gap-2">
          {showIcon && <span>{config.icon}</span>}
          <span className="text-sm font-medium">{config.label}</span>
          <span className="text-xs text-muted-foreground">({progress}%)</span>
        </div>
        {showProgress && (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                backgroundColor: config.color,
              }}
            />
          </div>
        )}
      </div>
    );
  }

  // Detailed variant - with description
  if (variant === "detailed") {
    return (
      <div className={cn("space-y-1", className)}>
        <Badge
          variant="outline"
          className="inline-flex items-center gap-1"
          style={{
            backgroundColor: config.bgColor,
            color: config.textColor,
            borderColor: config.color,
          }}
        >
          {showIcon && <span>{config.icon}</span>}
          {config.label}
        </Badge>
        <p className="text-xs text-muted-foreground">{config.description}</p>
        {isSteadfastApprovalPending(status) && (
          <p className="text-xs text-amber-600 font-medium">
            ⚠️ Requires admin approval
          </p>
        )}
        {isSteadfastUnknown(status) && (
          <p className="text-xs text-red-600 font-medium">
            ❗ Contact support team
          </p>
        )}
      </div>
    );
  }

  // Default variant - badge with optional icon
  return (
    <Badge
      variant="outline"
      className={cn("inline-flex items-center gap-1", className)}
      style={{
        backgroundColor: config.bgColor,
        color: config.textColor,
        borderColor: config.color,
      }}
    >
      {showIcon && <span>{config.icon}</span>}
      {config.label}
    </Badge>
  );
}

interface SteadfastStatusIndicatorProps {
  status: SteadfastStatus;
  size?: "sm" | "md" | "lg";
  className?: string;
  showTooltip?: boolean;
}

/**
 * Steadfast Status Indicator - Colored dot with optional tooltip
 */
export function SteadfastStatusIndicator({
  status,
  size = "md",
  className,
  showTooltip = true,
}: SteadfastStatusIndicatorProps) {
  const config = getSteadfastStatusConfig(status);

  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  };

  return (
    <div
      className={cn(
        "rounded-full border-2 border-white shadow-sm",
        sizeClasses[size],
        className
      )}
      style={{ backgroundColor: config.color }}
      title={showTooltip ? `${config.label}: ${config.description}` : undefined}
    />
  );
}

interface SteadfastStatusAlertProps {
  status: SteadfastStatus;
  onApprove?: () => void;
  onReject?: () => void;
  onContactSupport?: () => void;
  className?: string;
}

/**
 * Steadfast Status Alert - Shows alerts for statuses that need attention
 */
export function SteadfastStatusAlert({
  status,
  onApprove,
  onReject,
  onContactSupport,
  className,
}: SteadfastStatusAlertProps) {
  const config = getSteadfastStatusConfig(status);

  // Only show alerts for statuses that need attention
  if (!isSteadfastApprovalPending(status) && !isSteadfastUnknown(status)) {
    return null;
  }

  const isApprovalPending = isSteadfastApprovalPending(status);
  const isUnknown = isSteadfastUnknown(status);

  return (
    <Alert
      className={cn(
        isApprovalPending && "border-amber-200 bg-amber-50",
        isUnknown && "border-red-200 bg-red-50",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">{config.icon}</span>
            <span className="font-medium text-sm">{config.label}</span>
          </div>
          <AlertDescription className="text-sm">
            {config.description}
          </AlertDescription>
        </div>

        <div className="flex gap-2 ml-4">
          {isApprovalPending && (
            <>
              {onApprove && (
                <Button size="sm" variant="default" onClick={onApprove}>
                  Approve
                </Button>
              )}
              {onReject && (
                <Button size="sm" variant="outline" onClick={onReject}>
                  Reject
                </Button>
              )}
            </>
          )}

          {isUnknown && onContactSupport && (
            <Button size="sm" variant="default" onClick={onContactSupport}>
              Contact Support
            </Button>
          )}
        </div>
      </div>
    </Alert>
  );
}

interface SteadfastStatusSummaryProps {
  statuses: { status: SteadfastStatus; count: number }[];
  className?: string;
}

/**
 * Steadfast Status Summary - Overview of Steadfast status counts
 */
export function SteadfastStatusSummary({
  statuses,
  className,
}: SteadfastStatusSummaryProps) {
  const totalConsignments = statuses.reduce((sum, { count }) => sum + count, 0);

  const categoryStats = {
    approval_pending: statuses
      .filter(({ status }) => isSteadfastApprovalPending(status))
      .reduce((sum, { count }) => sum + count, 0),
    completed: statuses
      .filter(({ status }) => isSteadfastCompleted(status))
      .reduce((sum, { count }) => sum + count, 0),
    cancelled: statuses
      .filter(({ status }) => isSteadfastCancelled(status))
      .reduce((sum, { count }) => sum + count, 0),
    unknown: statuses
      .filter(({ status }) => isSteadfastUnknown(status))
      .reduce((sum, { count }) => sum + count, 0),
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Category Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
          <div className="text-lg font-bold text-amber-800">
            {categoryStats.approval_pending}
          </div>
          <div className="text-sm text-amber-600">Pending Approval</div>
        </div>
        <div className="p-3 rounded-lg bg-green-50 border border-green-200">
          <div className="text-lg font-bold text-green-800">
            {categoryStats.completed}
          </div>
          <div className="text-sm text-green-600">Completed</div>
        </div>
        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
          <div className="text-lg font-bold text-red-800">
            {categoryStats.cancelled}
          </div>
          <div className="text-sm text-red-600">Cancelled</div>
        </div>
        <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
          <div className="text-lg font-bold text-gray-800">
            {categoryStats.unknown}
          </div>
          <div className="text-sm text-gray-600">Unknown</div>
        </div>
      </div>

      {/* Detailed Status Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {statuses.map(({ status, count }) => {
          const config = getSteadfastStatusConfig(status);
          const percentage =
            totalConsignments > 0
              ? ((count / totalConsignments) * 100).toFixed(1)
              : "0";

          return (
            <div
              key={status}
              className="p-3 rounded-lg border border-gray-200 bg-white"
            >
              <div className="flex items-center space-x-2 mb-2">
                <SteadfastStatusIndicator status={status} size="sm" />
                <span className="text-sm font-medium">{config.label}</span>
              </div>
              <div className="space-y-1">
                <div className="text-xl font-bold">{count}</div>
                <div className="text-xs text-muted-foreground">
                  {percentage}% of total
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SteadfastToOrderStatusMapperProps {
  steadfastStatus: SteadfastStatus;
  onOrderStatusChange?: (orderStatus: string) => void;
  className?: string;
}

/**
 * Component showing mapping between Steadfast and Order statuses
 */
export function SteadfastToOrderStatusMapper({
  steadfastStatus,
  onOrderStatusChange,
  className,
}: SteadfastToOrderStatusMapperProps) {
  const steadfastConfig = getSteadfastStatusConfig(steadfastStatus);
  const mappedOrderStatus = mapSteadfastToOrderStatus(steadfastStatus);

  return (
    <div className={cn("p-4 border rounded-lg bg-gray-50", className)}>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700">
            Steadfast Status
          </label>
          <div className="mt-1">
            <SteadfastStatusBadge status={steadfastStatus} variant="detailed" />
          </div>
        </div>

        <div className="flex items-center justify-center">
          <div className="text-gray-400 text-sm">↓ Maps to ↓</div>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">
            Order Status
          </label>
          <div className="mt-1">
            <Badge variant="outline" className="text-sm">
              {mappedOrderStatus.replace(/_/g, " ").toUpperCase()}
            </Badge>
          </div>
        </div>

        {onOrderStatusChange && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOrderStatusChange(mappedOrderStatus)}
            className="w-full"
          >
            Update Order Status
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Get CSS classes for Steadfast status styling
 */
export function getSteadfastStatusClasses(status: SteadfastStatus): string {
  const config = getSteadfastStatusConfig(status);

  const baseClasses =
    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";

  return cn(
    baseClasses,
    `bg-[${config.bgColor}]`,
    `text-[${config.textColor}]`,
    `border border-[${config.color}]/20`
  );
}
