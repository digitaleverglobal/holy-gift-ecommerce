import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { prettifyStatusSlug } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";
import { BUILTIN_STATUS_TRANSITIONS } from "@/features/admin/orders/constants/order-constants";

// Order status type based on the schema
export type OrderStatus =
  | "pending"
  | "processing"
  | "delivered"
  | "completed"
  | "in_courier"
  | "cancelled"
  | "returned"
  | "partially_returned"
  | "confirmed"
  | "hold"
  | "pending_return"
  | "damaged"
  | "hand_delivery"
  | "hand_delivery_completed"
  | "other";

// Status configuration interface
interface StatusConfig {
  label: string;
  description: string;
  variant:
    | "default"
    | "secondary"
    | "destructive"
    | "outline"
    | "success"
    | "warning"
    | "info";
  color: string;
  bgColor: string;
  textColor: string;
  icon?: string;
  priority: number; // For sorting (lower = higher priority)
}

// Comprehensive status configuration
const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  pending: {
    label: "Pending",
    description: "Order is waiting to be processed",
    variant: "warning",
    color: "#F59E0B",
    bgColor: "#FEF3C7",
    textColor: "#92400E",
    icon: "⏳",
    priority: 1,
  },
  processing: {
    label: "Processing",
    description: "Order is being prepared",
    variant: "info",
    color: "#3B82F6",
    bgColor: "#DBEAFE",
    textColor: "#1E40AF",
    icon: "⚙️",
    priority: 2,
  },
  confirmed: {
    label: "Confirmed",
    description: "Order has been confirmed",
    variant: "success",
    color: "#10B981",
    bgColor: "#D1FAE5",
    textColor: "#065F46",
    icon: "✅",
    priority: 3,
  },
  in_courier: {
    label: "In Courier",
    description: "Order is with delivery partner",
    variant: "info",
    color: "#6366F1",
    bgColor: "#E0E7FF",
    textColor: "#3730A3",
    icon: "🚛",
    priority: 4,
  },
  hand_delivery: {
    label: "Hand Delivery",
    description: "Order is out for hand delivery",
    variant: "info",
    color: "#8B5CF6",
    bgColor: "#EDE9FE",
    textColor: "#5B21B6",
    icon: "👤",
    priority: 5,
  },
  delivered: {
    label: "Delivered",
    description: "Order has been delivered to customer",
    variant: "success",
    color: "#059669",
    bgColor: "#ECFDF5",
    textColor: "#047857",
    icon: "📦",
    priority: 6,
  },
  hand_delivery_completed: {
    label: "Hand Delivery Completed",
    description: "Hand delivery has been completed",
    variant: "success",
    color: "#059669",
    bgColor: "#ECFDF5",
    textColor: "#047857",
    icon: "✅",
    priority: 7,
  },
  completed: {
    label: "Completed",
    description: "Order has been successfully completed",
    variant: "success",
    color: "#22C55E",
    bgColor: "#F0FDF4",
    textColor: "#15803D",
    icon: "🎉",
    priority: 8,
  },
  hold: {
    label: "On Hold",
    description: "Order is temporarily on hold",
    variant: "warning",
    color: "#F59E0B",
    bgColor: "#FFFBEB",
    textColor: "#D97706",
    icon: "⏸️",
    priority: 9,
  },
  pending_return: {
    label: "Pending Return",
    description: "Return request is pending",
    variant: "warning",
    color: "#EF4444",
    bgColor: "#FEF2F2",
    textColor: "#DC2626",
    icon: "🔄",
    priority: 10,
  },
  partially_returned: {
    label: "Partially Returned",
    description: "Part of the order has been returned",
    variant: "warning",
    color: "#F59E0B",
    bgColor: "#FFFBEB",
    textColor: "#D97706",
    icon: "↩️",
    priority: 11,
  },
  returned: {
    label: "Returned",
    description: "Order has been returned",
    variant: "destructive",
    color: "#EF4444",
    bgColor: "#FEF2F2",
    textColor: "#DC2626",
    icon: "↩️",
    priority: 12,
  },
  damaged: {
    label: "Damaged",
    description: "Order was damaged during delivery",
    variant: "destructive",
    color: "#EF4444",
    bgColor: "#FEF2F2",
    textColor: "#DC2626",
    icon: "💥",
    priority: 13,
  },
  cancelled: {
    label: "Cancelled",
    description: "Order has been cancelled",
    variant: "destructive",
    color: "#6B7280",
    bgColor: "#F9FAFB",
    textColor: "#374151",
    icon: "❌",
    priority: 14,
  },
  other: {
    label: "Other",
    description: "Custom order status",
    variant: "secondary",
    color: "#6B7280",
    bgColor: "#F3F4F6",
    textColor: "#374151",
    icon: "❓",
    priority: 15,
  },
};

/**
 * Neutral config for slugs the static registry doesn't know (custom statuses
 * or legacy values). Label is the prettified slug — plan §8 graceful
 * degradation — so an unknown status never renders as "Other" or blank.
 */
function getUnknownStatusConfig(status: string): StatusConfig {
  return {
    label: prettifyStatusSlug(status),
    description: "Custom or unrecognized order status",
    variant: "secondary",
    color: "#6B7280",
    bgColor: "#F3F4F6",
    textColor: "#374151",
    icon: "❓",
    priority: 9999,
  };
}

/**
 * Get formatted status configuration. Accepts any slug: known built-ins get
 * their full config, unknown/custom slugs get a prettified neutral badge.
 */
export function getStatusConfig(status: string): StatusConfig {
  const config = STATUS_CONFIG[status as OrderStatus];
  return config || getUnknownStatusConfig(status);
}

/**
 * Get formatted status label
 */
export function formatOrderStatus(status: string): string {
  const config = getStatusConfig(status);
  return config.label;
}

/**
 * Get status description
 */
export function getStatusDescription(status: string): string {
  const config = getStatusConfig(status);
  return config.description;
}

/**
 * Get status color
 */
export function getStatusColor(status: string): string {
  const config = getStatusConfig(status);
  return config.color;
}

/**
 * Get status background color
 */
export function getStatusBgColor(status: string): string {
  const config = getStatusConfig(status);
  return config.bgColor;
}

/**
 * Get status text color
 */
export function getStatusTextColor(status: string): string {
  const config = getStatusConfig(status);
  return config.textColor;
}

/**
 * Get status icon
 */
export function getStatusIcon(status: string): string {
  const config = getStatusConfig(status);
  return config.icon || "📋";
}

/**
 * Get status priority (for sorting)
 */
export function getStatusPriority(status: string): number {
  const config = getStatusConfig(status);
  return config.priority;
}

/**
 * Check if status is active (not completed, cancelled, or returned)
 */
export function isActiveStatus(status: string): boolean {
  const inactiveStatuses: OrderStatus[] = [
    "completed",
    "cancelled",
    "returned",
    "partially_returned",
    "damaged",
  ];
  return !inactiveStatuses.includes(status as OrderStatus);
}

/**
 * Check if status is completed
 */
export function isCompletedStatus(status: string): boolean {
  const completedStatuses: OrderStatus[] = [
    "completed",
    "delivered",
    "hand_delivery_completed",
  ];
  return completedStatuses.includes(status as OrderStatus);
}

/**
 * Check if status is in progress
 */
export function isInProgressStatus(status: string): boolean {
  const inProgressStatuses: OrderStatus[] = [
    "processing",
    "confirmed",
    "in_courier",
    "hand_delivery",
  ];
  return inProgressStatuses.includes(status as OrderStatus);
}

/**
 * Check if status is problematic
 */
export function isProblematicStatus(status: string): boolean {
  const problematicStatuses: OrderStatus[] = [
    "cancelled",
    "returned",
    "partially_returned",
    "damaged",
    "hold",
    "pending_return",
  ];
  return problematicStatuses.includes(status as OrderStatus);
}

/**
 * Get all available order statuses
 */
export function getAllOrderStatuses(): OrderStatus[] {
  return Object.keys(STATUS_CONFIG) as OrderStatus[];
}

/**
 * Get statuses by category
 */
export function getStatusesByCategory() {
  return {
    active: getAllOrderStatuses().filter(isActiveStatus),
    completed: getAllOrderStatuses().filter(isCompletedStatus),
    inProgress: getAllOrderStatuses().filter(isInProgressStatus),
    problematic: getAllOrderStatuses().filter(isProblematicStatus),
  };
}

/**
 * Sort statuses by priority
 */
export function sortStatusesByPriority(statuses: OrderStatus[]): OrderStatus[] {
  return statuses.sort((a, b) => getStatusPriority(a) - getStatusPriority(b));
}

/**
 * Get next possible statuses based on current status. Sources the canonical
 * built-in transition matrix (order-constants.ts) instead of a local copy, so
 * demo/preview helpers can no longer drift from what the APIs enforce.
 * (Live order flows use the registry: useOrderStatuses / orderUpdateService /
 * assertTransitionAllowed server-side.)
 */
export function getNextPossibleStatuses(currentStatus: string): OrderStatus[] {
  const allowed =
    BUILTIN_STATUS_TRANSITIONS[currentStatus as OrderStatus] || [];
  return [...allowed] as OrderStatus[];
}

/**
 * Validate if status transition is allowed
 */
export function isStatusTransitionAllowed(
  from: string,
  to: string
): boolean {
  const allowedTransitions = getNextPossibleStatuses(from);
  return allowedTransitions.includes(to as OrderStatus);
}

/**
 * Get status progress percentage (0-100)
 */
export function getStatusProgress(status: string): number {
  const progressMap: Record<OrderStatus, number> = {
    pending: 10,
    processing: 25,
    confirmed: 40,
    in_courier: 60,
    hand_delivery: 60,
    delivered: 85,
    hand_delivery_completed: 85,
    completed: 100,
    hold: 30,
    pending_return: 70,
    partially_returned: 50,
    returned: 0,
    damaged: 0,
    cancelled: 0,
    other: 20,
  };

  return progressMap[status as OrderStatus] || 0;
}

/**
 * Format status with icon and label
 */
export function formatStatusWithIcon(status: string): string {
  const config = getStatusConfig(status);
  return `${config.icon} ${config.label}`;
}

/**
 * Get status variant for Badge component
 */
export function getStatusVariant(
  status: string
): "default" | "secondary" | "destructive" | "outline" {
  const config = getStatusConfig(status);
  // Map custom variants to available Badge variants
  const variantMap = {
    success: "default" as const,
    warning: "secondary" as const,
    info: "outline" as const,
  };

  return (
    variantMap[config.variant as keyof typeof variantMap] ||
    (config.variant as "default" | "secondary" | "destructive" | "outline")
  );
}

/**
 * Format order status for display in lists
 */
export function formatOrderStatusForList(
  status: string,
  showIcon: boolean = true
): string {
  if (showIcon) {
    return formatStatusWithIcon(status);
  }
  return formatOrderStatus(status);
}

/**
 * Get CSS classes for status styling
 */
export function getStatusClasses(status: string): string {
  const config = getStatusConfig(status);

  const baseClasses =
    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";

  return cn(
    baseClasses,
    `bg-[${config.bgColor}]`,
    `text-[${config.textColor}]`,
    `border border-[${config.color}]/20`
  );
}

/**
 * Format status for API responses
 */
export function formatStatusForApi(status: string): OrderStatus {
  // Handle case variations and clean up status strings
  const cleanStatus = status.toLowerCase().trim().replace(/\s+/g, "_");

  // Check if it's a valid status
  if (Object.keys(STATUS_CONFIG).includes(cleanStatus)) {
    return cleanStatus as OrderStatus;
  }

  return "other";
}

// =============================================================================
// STEADFAST COURIER STATUS INTEGRATION
// =============================================================================

/**
 * Steadfast courier status type based on their API documentation
 */
export type SteadfastStatus =
  | "pending"
  | "delivered_approval_pending"
  | "partial_delivered_approval_pending"
  | "cancelled_approval_pending"
  | "unknown_approval_pending"
  | "delivered"
  | "partial_delivered"
  | "cancelled"
  | "hold"
  | "in_review"
  | "unknown";

/**
 * Steadfast status configuration
 */
interface SteadfastStatusConfig {
  label: string;
  description: string;
  variant:
    | "default"
    | "secondary"
    | "destructive"
    | "outline"
    | "success"
    | "warning"
    | "info";
  color: string;
  bgColor: string;
  textColor: string;
  icon: string;
  priority: number;
  category:
    | "pending"
    | "approval_pending"
    | "completed"
    | "cancelled"
    | "unknown";
}

/**
 * Steadfast status configuration mapping
 */
const STEADFAST_STATUS_CONFIG: Record<SteadfastStatus, SteadfastStatusConfig> =
  {
    pending: {
      label: "Pending",
      description: "Consignment is not delivered or cancelled yet",
      variant: "warning",
      color: "#F59E0B",
      bgColor: "#FEF3C7",
      textColor: "#92400E",
      icon: "⏳",
      priority: 1,
      category: "pending",
    },
    in_review: {
      label: "In Review",
      description: "Order is placed and waiting to be reviewed",
      variant: "info",
      color: "#3B82F6",
      bgColor: "#DBEAFE",
      textColor: "#1E40AF",
      icon: "👀",
      priority: 2,
      category: "pending",
    },
    hold: {
      label: "On Hold",
      description: "Consignment is held",
      variant: "warning",
      color: "#F59E0B",
      bgColor: "#FFFBEB",
      textColor: "#D97706",
      icon: "⏸️",
      priority: 3,
      category: "pending",
    },
    delivered_approval_pending: {
      label: "Delivered (Approval Pending)",
      description: "Consignment is delivered but waiting for admin approval",
      variant: "warning",
      color: "#059669",
      bgColor: "#ECFDF5",
      textColor: "#047857",
      icon: "📦⏳",
      priority: 4,
      category: "approval_pending",
    },
    partial_delivered_approval_pending: {
      label: "Partially Delivered (Approval Pending)",
      description:
        "Consignment is delivered partially and waiting for admin approval",
      variant: "warning",
      color: "#F59E0B",
      bgColor: "#FFFBEB",
      textColor: "#D97706",
      icon: "📦⚠️",
      priority: 5,
      category: "approval_pending",
    },
    cancelled_approval_pending: {
      label: "Cancelled (Approval Pending)",
      description: "Consignment is cancelled and waiting for admin approval",
      variant: "warning",
      color: "#EF4444",
      bgColor: "#FEF2F2",
      textColor: "#DC2626",
      icon: "❌⏳",
      priority: 6,
      category: "approval_pending",
    },
    unknown_approval_pending: {
      label: "Unknown (Approval Pending)",
      description: "Unknown Pending status. Need contact with the support team",
      variant: "warning",
      color: "#6B7280",
      bgColor: "#F9FAFB",
      textColor: "#374151",
      icon: "❓⏳",
      priority: 7,
      category: "approval_pending",
    },
    delivered: {
      label: "Delivered",
      description: "Consignment is delivered and balance added",
      variant: "success",
      color: "#059669",
      bgColor: "#ECFDF5",
      textColor: "#047857",
      icon: "✅",
      priority: 8,
      category: "completed",
    },
    partial_delivered: {
      label: "Partially Delivered",
      description: "Consignment is partially delivered and balance added",
      variant: "warning",
      color: "#F59E0B",
      bgColor: "#FFFBEB",
      textColor: "#D97706",
      icon: "📦⚠️",
      priority: 9,
      category: "completed",
    },
    cancelled: {
      label: "Cancelled",
      description: "Consignment is cancelled and balance updated",
      variant: "destructive",
      color: "#EF4444",
      bgColor: "#FEF2F2",
      textColor: "#DC2626",
      icon: "❌",
      priority: 10,
      category: "cancelled",
    },
    unknown: {
      label: "Unknown",
      description: "Unknown status. Need contact with the support team",
      variant: "secondary",
      color: "#6B7280",
      bgColor: "#F9FAFB",
      textColor: "#374151",
      icon: "❓",
      priority: 11,
      category: "unknown",
    },
  };

/**
 * Mapping between Steadfast statuses and internal order statuses
 */
const STEADFAST_TO_ORDER_STATUS_MAP: Record<SteadfastStatus, OrderStatus> = {
  pending: "in_courier",
  in_review: "in_courier",
  hold: "hold",
  delivered_approval_pending: "delivered",
  partial_delivered_approval_pending: "partially_returned",
  cancelled_approval_pending: "cancelled",
  unknown_approval_pending: "other",
  delivered: "delivered",
  partial_delivered: "partially_returned",
  cancelled: "cancelled",
  unknown: "other",
};

/**
 * Reverse mapping from order status to possible Steadfast statuses
 */
const ORDER_TO_STEADFAST_STATUS_MAP: Record<OrderStatus, SteadfastStatus[]> = {
  pending: ["pending"],
  processing: ["in_review"],
  confirmed: ["in_review"],
  in_courier: ["pending", "in_review"],
  hand_delivery: ["pending"],
  delivered: ["delivered", "delivered_approval_pending"],
  hand_delivery_completed: ["delivered"],
  completed: ["delivered"],
  hold: ["hold"],
  pending_return: ["cancelled_approval_pending"],
  partially_returned: [
    "partial_delivered",
    "partial_delivered_approval_pending",
  ],
  returned: ["cancelled"],
  damaged: ["cancelled"],
  cancelled: ["cancelled", "cancelled_approval_pending"],
  other: ["unknown", "unknown_approval_pending"],
};

/**
 * Get Steadfast status configuration
 */
export function getSteadfastStatusConfig(
  status: SteadfastStatus
): SteadfastStatusConfig {
  return STEADFAST_STATUS_CONFIG[status] || STEADFAST_STATUS_CONFIG.unknown;
}

/**
 * Format Steadfast status for display
 */
export function formatSteadfastStatus(status: SteadfastStatus): string {
  const config = getSteadfastStatusConfig(status);
  return config.label;
}

/**
 * Get Steadfast status description
 */
export function getSteadfastStatusDescription(status: SteadfastStatus): string {
  const config = getSteadfastStatusConfig(status);
  return config.description;
}

/**
 * Convert Steadfast status to internal order status
 */
export function mapSteadfastToOrderStatus(
  steadfastStatus: SteadfastStatus
): OrderStatus {
  return STEADFAST_TO_ORDER_STATUS_MAP[steadfastStatus] || "other";
}

/**
 * Convert internal order status to possible Steadfast statuses
 */
export function mapOrderStatusToSteadfast(
  orderStatus: OrderStatus
): SteadfastStatus[] {
  return ORDER_TO_STEADFAST_STATUS_MAP[orderStatus] || ["unknown"];
}

/**
 * Check if Steadfast status requires admin approval
 */
export function isSteadfastApprovalPending(status: SteadfastStatus): boolean {
  const config = getSteadfastStatusConfig(status);
  return config.category === "approval_pending";
}

/**
 * Check if Steadfast status is completed
 */
export function isSteadfastCompleted(status: SteadfastStatus): boolean {
  const config = getSteadfastStatusConfig(status);
  return config.category === "completed";
}

/**
 * Check if Steadfast status is cancelled
 */
export function isSteadfastCancelled(status: SteadfastStatus): boolean {
  const config = getSteadfastStatusConfig(status);
  return config.category === "cancelled";
}

/**
 * Check if Steadfast status is unknown/needs support
 */
export function isSteadfastUnknown(status: SteadfastStatus): boolean {
  const config = getSteadfastStatusConfig(status);
  return config.category === "unknown";
}

/**
 * Get all Steadfast statuses by category
 */
export function getSteadfastStatusesByCategory() {
  const statuses = Object.keys(STEADFAST_STATUS_CONFIG) as SteadfastStatus[];

  return {
    pending: statuses.filter(
      (status) => STEADFAST_STATUS_CONFIG[status].category === "pending"
    ),
    approval_pending: statuses.filter(
      (status) =>
        STEADFAST_STATUS_CONFIG[status].category === "approval_pending"
    ),
    completed: statuses.filter(
      (status) => STEADFAST_STATUS_CONFIG[status].category === "completed"
    ),
    cancelled: statuses.filter(
      (status) => STEADFAST_STATUS_CONFIG[status].category === "cancelled"
    ),
    unknown: statuses.filter(
      (status) => STEADFAST_STATUS_CONFIG[status].category === "unknown"
    ),
  };
}

/**
 * Format Steadfast status with icon
 */
export function formatSteadfastStatusWithIcon(status: SteadfastStatus): string {
  const config = getSteadfastStatusConfig(status);
  return `${config.icon} ${config.label}`;
}

/**
 * Get Steadfast status priority for sorting
 */
export function getSteadfastStatusPriority(status: SteadfastStatus): number {
  const config = getSteadfastStatusConfig(status);
  return config.priority;
}

/**
 * Sort Steadfast statuses by priority
 */
export function sortSteadfastStatusesByPriority(
  statuses: SteadfastStatus[]
): SteadfastStatus[] {
  return statuses.sort(
    (a, b) => getSteadfastStatusPriority(a) - getSteadfastStatusPriority(b)
  );
}

/**
 * Parse Steadfast status from API response
 */
export function parseSteadfastStatus(status: string): SteadfastStatus {
  const cleanStatus = status.toLowerCase().trim();

  // Direct match
  if (Object.keys(STEADFAST_STATUS_CONFIG).includes(cleanStatus)) {
    return cleanStatus as SteadfastStatus;
  }

  // Handle common variations
  const statusMappings: Record<string, SteadfastStatus> = {
    delivery_approval_pending: "delivered_approval_pending",
    partial_delivery_approval_pending: "partial_delivered_approval_pending",
    cancel_approval_pending: "cancelled_approval_pending",
    partial_delivery: "partial_delivered",
    delivery: "delivered",
    review: "in_review",
  };

  return statusMappings[cleanStatus] || "unknown";
}

/**
 * Get progress percentage for Steadfast status (0-100)
 */
export function getSteadfastStatusProgress(status: SteadfastStatus): number {
  const progressMap: Record<SteadfastStatus, number> = {
    pending: 30,
    in_review: 20,
    hold: 25,
    delivered_approval_pending: 85,
    partial_delivered_approval_pending: 75,
    cancelled_approval_pending: 10,
    unknown_approval_pending: 50,
    delivered: 100,
    partial_delivered: 80,
    cancelled: 0,
    unknown: 10,
  };

  return progressMap[status] || 0;
}

/**
 * Unified status formatter that handles both order and Steadfast statuses
 */
export function formatUnifiedStatus(
  status: string,
  type: "order" | "steadfast" = "order"
): string {
  if (type === "steadfast") {
    const steadfastStatus = parseSteadfastStatus(status);
    return formatSteadfastStatus(steadfastStatus);
  } else {
    const orderStatus = formatStatusForApi(status);
    return formatOrderStatus(orderStatus);
  }
}

/**
 * Get unified status configuration for both types
 */
export function getUnifiedStatusConfig(
  status: string,
  type: "order" | "steadfast" = "order"
) {
  if (type === "steadfast") {
    const steadfastStatus = parseSteadfastStatus(status);
    return getSteadfastStatusConfig(steadfastStatus);
  } else {
    const orderStatus = formatStatusForApi(status);
    return getStatusConfig(orderStatus);
  }
}

/**
 * Check if status needs attention (approval pending, unknown, etc.)
 */
export function statusNeedsAttention(
  status: string,
  type: "order" | "steadfast" = "order"
): boolean {
  if (type === "steadfast") {
    const steadfastStatus = parseSteadfastStatus(status);
    return (
      isSteadfastApprovalPending(steadfastStatus) ||
      isSteadfastUnknown(steadfastStatus)
    );
  } else {
    const orderStatus = formatStatusForApi(status);
    return isProblematicStatus(orderStatus);
  }
}
