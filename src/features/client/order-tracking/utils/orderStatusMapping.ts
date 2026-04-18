import {
  Package,
  ShoppingCart,
  Truck,
  CheckCircle,
  XCircle,
  RotateCcw,
  Clock,
  AlertTriangle,
  HandMetal,
  Pause,
} from "lucide-react";

export interface OrderStep {
  key: string;
  label: string;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  isCompleted: boolean;
  isActive: boolean;
  completedAt?: string;
}

export interface OrderStatusConfig {
  status: string;
  displayName: string;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  stepIndex: number;
  isNegative?: boolean;
}

// Order status configurations with user-friendly names
export const ORDER_STATUS_CONFIG: Record<string, OrderStatusConfig> = {
  pending: {
    status: "pending",
    displayName: "Order Placed",
    description: "Your order has been received and is waiting for confirmation",
    icon: ShoppingCart,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    stepIndex: 0,
  },
  confirmed: {
    status: "confirmed",
    displayName: "Order Confirmed",
    description: "Your order has been confirmed and is being prepared",
    icon: CheckCircle,
    color: "text-green-600",
    bgColor: "bg-green-100",
    stepIndex: 1,
  },
  processing: {
    status: "processing",
    displayName: "Processing",
    description: "Your order is being packed and prepared for shipment",
    icon: Package,
    color: "text-orange-600",
    bgColor: "bg-orange-100",
    stepIndex: 2,
  },
  in_courier: {
    status: "in_courier",
    displayName: "Out for Delivery",
    description: "Your order is with our delivery partner and on its way",
    icon: Truck,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    stepIndex: 3,
  },
  hand_delivery: {
    status: "hand_delivery",
    displayName: "Hand Delivery",
    description: "Your order is being delivered by our team",
    icon: HandMetal,
    color: "text-indigo-600",
    bgColor: "bg-indigo-100",
    stepIndex: 3,
  },
  delivered: {
    status: "delivered",
    displayName: "Delivered",
    description: "Your order has been delivered successfully",
    icon: CheckCircle,
    color: "text-green-600",
    bgColor: "bg-green-100",
    stepIndex: 4,
  },
  hand_delivery_completed: {
    status: "hand_delivery_completed",
    displayName: "Delivered",
    description: "Your order has been delivered by our team",
    icon: CheckCircle,
    color: "text-green-600",
    bgColor: "bg-green-100",
    stepIndex: 4,
  },
  completed: {
    status: "completed",
    displayName: "Completed",
    description:
      "Order completed successfully. Thank you for shopping with us!",
    icon: CheckCircle,
    color: "text-green-700",
    bgColor: "bg-green-200",
    stepIndex: 5,
  },
  // Negative statuses
  cancelled: {
    status: "cancelled",
    displayName: "Cancelled",
    description: "Your order has been cancelled",
    icon: XCircle,
    color: "text-red-600",
    bgColor: "bg-red-100",
    stepIndex: -1,
    isNegative: true,
  },
  returned: {
    status: "returned",
    displayName: "Returned",
    description: "Your order has been returned",
    icon: RotateCcw,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
    stepIndex: -1,
    isNegative: true,
  },
  partially_returned: {
    status: "partially_returned",
    displayName: "Partially Returned",
    description: "Some items from your order have been returned",
    icon: RotateCcw,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
    stepIndex: -1,
    isNegative: true,
  },
  pending_return: {
    status: "pending_return",
    displayName: "Return Pending",
    description: "Your return request is being processed",
    icon: Clock,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
    stepIndex: -1,
    isNegative: true,
  },
  hold: {
    status: "hold",
    displayName: "On Hold",
    description: "Your order is temporarily on hold",
    icon: Pause,
    color: "text-gray-600",
    bgColor: "bg-gray-100",
    stepIndex: -1,
    isNegative: true,
  },
  damaged: {
    status: "damaged",
    displayName: "Damaged",
    description: "Your order was damaged during delivery",
    icon: AlertTriangle,
    color: "text-red-600",
    bgColor: "bg-red-100",
    stepIndex: -1,
    isNegative: true,
  },
  in_complete: {
    status: "in_complete",
    displayName: "Incomplete",
    description: "Your order is incomplete",
    icon: AlertTriangle,
    color: "text-orange-600",
    bgColor: "bg-orange-100",
    stepIndex: -1,
    isNegative: true,
  },
  other: {
    status: "other",
    displayName: "Under Review",
    description: "Your order status is being updated",
    icon: Clock,
    color: "text-gray-600",
    bgColor: "bg-gray-100",
    stepIndex: -1,
  },
};

// Standard order flow steps
export const STANDARD_ORDER_STEPS = [
  "pending",
  "confirmed",
  "processing",
  "in_courier",
  "delivered",
  "completed",
];

// Alternative delivery flow
export const HAND_DELIVERY_STEPS = [
  "pending",
  "confirmed",
  "processing",
  "hand_delivery",
  "hand_delivery_completed",
  "completed",
];

export function getOrderSteps(
  orderStatus: string,
  createdAt: string,
  deliveredAt?: string,
  completedAt?: string
): OrderStep[] {
  // Determine which flow to use
  const isHandDelivery =
    orderStatus === "hand_delivery" ||
    orderStatus === "hand_delivery_completed";
  const steps = isHandDelivery ? HAND_DELIVERY_STEPS : STANDARD_ORDER_STEPS;

  // Handle negative statuses
  if (ORDER_STATUS_CONFIG[orderStatus]?.isNegative) {
    const config = ORDER_STATUS_CONFIG[orderStatus];
    return [
      {
        key: orderStatus,
        label: config.displayName,
        description: config.description,
        icon: config.icon,
        color: config.color,
        bgColor: config.bgColor,
        isCompleted: true,
        isActive: true,
      },
    ];
  }

  const currentStepIndex = ORDER_STATUS_CONFIG[orderStatus]?.stepIndex ?? 0;

  return steps.map((stepStatus, index) => {
    const config = ORDER_STATUS_CONFIG[stepStatus];
    const isCompleted =
      index < currentStepIndex ||
      (index === currentStepIndex &&
        orderStatus === stepStatus &&
        ["delivered", "hand_delivery_completed", "completed"].includes(
          orderStatus
        ));
    const isActive = index === currentStepIndex;

    let completedAt_: string | undefined;
    if (stepStatus === "pending") completedAt_ = createdAt;
    if (stepStatus === "delivered" && deliveredAt) completedAt_ = deliveredAt;
    if (stepStatus === "hand_delivery_completed" && deliveredAt)
      completedAt_ = deliveredAt;
    if (stepStatus === "completed" && completedAt) completedAt_ = completedAt;

    return {
      key: stepStatus,
      label: config.displayName,
      description: config.description,
      icon: config.icon,
      color: config.color,
      bgColor: config.bgColor,
      isCompleted,
      isActive,
      completedAt: completedAt_,
    };
  });
}

export function getOrderStatusConfig(status: string): OrderStatusConfig {
  return ORDER_STATUS_CONFIG[status] || ORDER_STATUS_CONFIG.other;
}
