// import { useState, useCallback, useMemo } from "react";
// import {
//   OrderStatus,
//   getNextPossibleStatuses,
//   isStatusTransitionAllowed,
//   getStatusConfig,
//   getStatusProgress,
//   isActiveStatus,
//   isCompletedStatus,
//   isProblematicStatus,
// } from "@/utils/orderStatusFormatter";

// interface UseOrderStatusOptions {
//   initialStatus?: OrderStatus;
//   onStatusChange?: (
//     newStatus: OrderStatus,
//     previousStatus: OrderStatus
//   ) => void;
//   allowedTransitions?: OrderStatus[];
// }

// interface UseOrderStatusReturn {
//   currentStatus: OrderStatus;
//   statusConfig: ReturnType<typeof getStatusConfig>;
//   progress: number;

//   // Status checkers
//   isActive: boolean;
//   isCompleted: boolean;
//   isProblematic: boolean;

//   // Transition management
//   nextPossibleStatuses: OrderStatus[];
//   canTransitionTo: (targetStatus: OrderStatus) => boolean;
//   transitionTo: (newStatus: OrderStatus) => boolean;

//   // History
//   statusHistory: { status: OrderStatus; timestamp: Date }[];

//   // Utilities
//   getStatusLabel: () => string;
//   getStatusDescription: () => string;
//   getStatusIcon: () => string;
//   getStatusColor: () => string;
// }

// /**
//  * Custom hook for managing order status state and transitions
//  */
// export function useOrderStatus(
//   options: UseOrderStatusOptions = {}
// ): UseOrderStatusReturn {
//   const {
//     initialStatus = "pending",
//     onStatusChange,
//     allowedTransitions,
//   } = options;

//   const [currentStatus, setCurrentStatus] =
//     useState<OrderStatus>(initialStatus);
//   const [statusHistory, setStatusHistory] = useState<
//     { status: OrderStatus; timestamp: Date }[]
//   >([{ status: initialStatus, timestamp: new Date() }]);

//   // Memoized status configuration
//   const statusConfig = useMemo(
//     () => getStatusConfig(currentStatus),
//     [currentStatus]
//   );
//   const progress = useMemo(
//     () => getStatusProgress(currentStatus),
//     [currentStatus]
//   );

//   // Status checkers
//   const isActive = useMemo(
//     () => isActiveStatus(currentStatus),
//     [currentStatus]
//   );
//   const isCompleted = useMemo(
//     () => isCompletedStatus(currentStatus),
//     [currentStatus]
//   );
//   const isProblematic = useMemo(
//     () => isProblematicStatus(currentStatus),
//     [currentStatus]
//   );

//   // Get next possible statuses
//   const nextPossibleStatuses = useMemo(() => {
//     const possibleStatuses = getNextPossibleStatuses(currentStatus);
//     return allowedTransitions
//       ? possibleStatuses.filter((status) => allowedTransitions.includes(status))
//       : possibleStatuses;
//   }, [currentStatus, allowedTransitions]);

//   // Check if transition is allowed
//   const canTransitionTo = useCallback(
//     (targetStatus: OrderStatus): boolean => {
//       if (allowedTransitions && !allowedTransitions.includes(targetStatus)) {
//         return false;
//       }
//       return isStatusTransitionAllowed(currentStatus, targetStatus);
//     },
//     [currentStatus, allowedTransitions]
//   );

//   // Transition to new status
//   const transitionTo = useCallback(
//     (newStatus: OrderStatus): boolean => {
//       if (!canTransitionTo(newStatus)) {
//         console.warn(
//           `Status transition from ${currentStatus} to ${newStatus} is not allowed`
//         );
//         return false;
//       }

//       const previousStatus = currentStatus;
//       setCurrentStatus(newStatus);

//       // Add to history
//       setStatusHistory((prev) => [
//         ...prev,
//         { status: newStatus, timestamp: new Date() },
//       ]);

//       // Call callback if provided
//       if (onStatusChange) {
//         onStatusChange(newStatus, previousStatus);
//       }

//       return true;
//     },
//     [currentStatus, canTransitionTo, onStatusChange]
//   );

//   // Utility functions
//   const getStatusLabel = useCallback(() => statusConfig.label, [statusConfig]);
//   const getStatusDescription = useCallback(
//     () => statusConfig.description,
//     [statusConfig]
//   );
//   const getStatusIcon = useCallback(
//     () => statusConfig.icon || "📋",
//     [statusConfig]
//   );
//   const getStatusColor = useCallback(() => statusConfig.color, [statusConfig]);

//   return {
//     currentStatus,
//     statusConfig,
//     progress,
//     isActive,
//     isCompleted,
//     isProblematic,
//     nextPossibleStatuses,
//     canTransitionTo,
//     transitionTo,
//     statusHistory,
//     getStatusLabel,
//     getStatusDescription,
//     getStatusIcon,
//     getStatusColor,
//   };
// }

// /**
//  * Hook for managing multiple order statuses (e.g., for order lists)
//  */
// export function useOrderStatusList(
//   orders: { id: string; status: OrderStatus }[]
// ) {
//   const statusCounts = useMemo(() => {
//     const counts: Record<OrderStatus, number> = {} as Record<
//       OrderStatus,
//       number
//     >;

//     orders.forEach((order) => {
//       counts[order.status] = (counts[order.status] || 0) + 1;
//     });

//     return counts;
//   }, [orders]);

//   const activeOrdersCount = useMemo(
//     () => orders.filter((order) => isActiveStatus(order.status)).length,
//     [orders]
//   );

//   const completedOrdersCount = useMemo(
//     () => orders.filter((order) => isCompletedStatus(order.status)).length,
//     [orders]
//   );

//   const problematicOrdersCount = useMemo(
//     () => orders.filter((order) => isProblematicStatus(order.status)).length,
//     [orders]
//   );

//   const totalProgress = useMemo(() => {
//     if (orders.length === 0) return 0;
//     const totalProgressPoints = orders.reduce(
//       (sum, order) => sum + getStatusProgress(order.status),
//       0
//     );
//     return Math.round(totalProgressPoints / orders.length);
//   }, [orders]);

//   return {
//     statusCounts,
//     activeOrdersCount,
//     completedOrdersCount,
//     problematicOrdersCount,
//     totalProgress,
//     totalOrders: orders.length,
//   };
// }

// /**
//  * Hook for status filtering and sorting
//  */
// export function useOrderStatusFilters() {
//   const [selectedStatuses, setSelectedStatuses] = useState<OrderStatus[]>([]);
//   const [sortBy, setSortBy] = useState<"priority" | "alphabetical" | "count">(
//     "priority"
//   );

//   const toggleStatus = useCallback((status: OrderStatus) => {
//     setSelectedStatuses((prev) =>
//       prev.includes(status)
//         ? prev.filter((s) => s !== status)
//         : [...prev, status]
//     );
//   }, []);

//   const clearFilters = useCallback(() => {
//     setSelectedStatuses([]);
//   }, []);

//   const filterOrders = useCallback(
//     (orders: { status: OrderStatus }[]) => {
//       if (selectedStatuses.length === 0) return orders;
//       return orders.filter((order) => selectedStatuses.includes(order.status));
//     },
//     [selectedStatuses]
//   );

//   return {
//     selectedStatuses,
//     sortBy,
//     setSortBy,
//     toggleStatus,
//     clearFilters,
//     filterOrders,
//     hasActiveFilters: selectedStatuses.length > 0,
//   };
// }
