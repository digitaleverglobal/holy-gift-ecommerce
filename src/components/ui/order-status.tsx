import React from "react";
import { Badge } from "@/components/ui/badge";
import {
  OrderStatus,
  formatOrderStatus,
  getStatusConfig,
  getStatusVariant,
  getStatusIcon,
  getStatusProgress,
  isActiveStatus,
  isCompletedStatus,
  isProblematicStatus,
} from "@/utils/orderStatusFormatter";
import { cn } from "@/lib/utils";

interface OrderStatusBadgeProps {
  status: OrderStatus;
  variant?: "default" | "detailed" | "minimal" | "progress";
  showIcon?: boolean;
  showProgress?: boolean;
  className?: string;
}

/**
 * Order Status Badge Component
 * Displays order status with proper styling and formatting
 */
export function OrderStatusBadge({
  status,
  variant = "default",
  showIcon = true,
  showProgress = false,
  className,
}: OrderStatusBadgeProps) {
  const config = getStatusConfig(status);
  const badgeVariant = getStatusVariant(status);
  const progress = getStatusProgress(status);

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
          variant={badgeVariant}
          className="inline-flex items-center gap-1"
        >
          {showIcon && <span>{config.icon}</span>}
          {config.label}
        </Badge>
        <p className="text-xs text-muted-foreground">{config.description}</p>
      </div>
    );
  }

  // Default variant - badge with optional icon
  return (
    <Badge
      variant={badgeVariant}
      className={cn("inline-flex items-center gap-1", className)}
      style={{
        backgroundColor: config.bgColor,
        color: config.textColor,
        borderColor: `${config.color}20`,
      }}
    >
      {showIcon && <span>{config.icon}</span>}
      {config.label}
    </Badge>
  );
}

interface OrderStatusIndicatorProps {
  status: OrderStatus;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Order Status Indicator - Colored dot indicator
 */
export function OrderStatusIndicator({
  status,
  size = "md",
  className,
}: OrderStatusIndicatorProps) {
  const config = getStatusConfig(status);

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
      title={config.description}
    />
  );
}

interface OrderStatusSelectProps {
  value: OrderStatus;
  onChange: (status: OrderStatus) => void;
  allowedStatuses?: OrderStatus[];
  disabled?: boolean;
  className?: string;
}

/**
 * Order Status Select Component
 * For changing order status with proper validation
 */
export function OrderStatusSelect({
  value,
  onChange,
  allowedStatuses,
  disabled = false,
  className,
}: OrderStatusSelectProps) {
  const currentConfig = getStatusConfig(value);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as OrderStatus)}
      disabled={disabled}
      className={cn(
        "px-3 py-2 border border-gray-300 rounded-md text-sm",
        "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
        "disabled:bg-gray-100 disabled:cursor-not-allowed",
        className
      )}
    >
      {(
        allowedStatuses ||
        (Object.keys(getStatusConfig(value)) as OrderStatus[])
      ).map((status) => {
        const config = getStatusConfig(status as OrderStatus);
        return (
          <option key={status} value={status}>
            {config.icon} {config.label}
          </option>
        );
      })}
    </select>
  );
}

interface OrderStatusTimelineProps {
  currentStatus: OrderStatus;
  completedStatuses?: OrderStatus[];
  className?: string;
}

/**
 * Order Status Timeline Component
 * Shows the progression of order statuses
 */
export function OrderStatusTimeline({
  currentStatus,
  completedStatuses = [],
  className,
}: OrderStatusTimelineProps) {
  const timelineStatuses: OrderStatus[] = [
    "pending",
    "processing",
    "confirmed",
    "in_courier",
    "delivered",
    "completed",
  ];

  const currentIndex = timelineStatuses.indexOf(currentStatus);

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      {timelineStatuses.map((status, index) => {
        const config = getStatusConfig(status);
        const isCompleted =
          completedStatuses.includes(status) || index < currentIndex;
        const isCurrent = status === currentStatus;

        return (
          <React.Fragment key={status}>
            <div className="flex flex-col items-center space-y-1">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium",
                  isCompleted || isCurrent
                    ? "text-white"
                    : "text-gray-400 bg-gray-200",
                  isCurrent && "ring-2 ring-blue-500 ring-offset-2"
                )}
                style={{
                  backgroundColor:
                    isCompleted || isCurrent ? config.color : undefined,
                }}
              >
                {config.icon}
              </div>
              <span
                className={cn(
                  "text-xs font-medium",
                  isCompleted || isCurrent ? "text-gray-900" : "text-gray-400"
                )}
              >
                {config.label}
              </span>
            </div>
            {index < timelineStatuses.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-0.5",
                  index < currentIndex ? "bg-green-500" : "bg-gray-200"
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

interface OrderStatusSummaryProps {
  statuses: { status: OrderStatus; count: number }[];
  className?: string;
}

/**
 * Order Status Summary Component
 * Shows overview of order statuses with counts
 */
export function OrderStatusSummary({
  statuses,
  className,
}: OrderStatusSummaryProps) {
  const totalOrders = statuses.reduce((sum, { count }) => sum + count, 0);

  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-4 gap-4", className)}>
      {statuses.map(({ status, count }) => {
        const config = getStatusConfig(status);
        const percentage =
          totalOrders > 0 ? ((count / totalOrders) * 100).toFixed(1) : "0";

        return (
          <div
            key={status}
            className="p-4 rounded-lg border border-gray-200 bg-white"
          >
            <div className="flex items-center space-x-2 mb-2">
              <OrderStatusIndicator status={status} />
              <span className="text-sm font-medium">{config.label}</span>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold">{count}</div>
              <div className="text-xs text-muted-foreground">
                {percentage}% of total
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Get status category styling
 */
export function getStatusCategoryClass(status: OrderStatus): string {
  if (isCompletedStatus(status)) return "text-green-600 bg-green-50";
  if (isProblematicStatus(status)) return "text-red-600 bg-red-50";
  if (isActiveStatus(status)) return "text-blue-600 bg-blue-50";
  return "text-gray-600 bg-gray-50";
}
