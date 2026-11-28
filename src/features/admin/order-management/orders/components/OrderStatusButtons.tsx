"use client";
import { Button } from "@/components/ui/button";
import React, { useMemo } from "react";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { useOrderQueryStore } from "../utils/order-query-store";
import { IOrderStatusCount } from "../types";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { canViewOrderStatus } from "@/features/admin/permission/lib/orderStatusVisibility";

// Status tab buttons are built from the order-status registry (plan §8):
// built-ins keep their canonical order, active custom statuses are appended
// (sort_order ≥ 100), and counts come from the existing orderStatusCount
// aggregation which groups by the stored order_status value — so custom tabs
// light up automatically with zero aggregation changes.
const OrderStatusButtons = ({
  orderStatusCount,
}: {
  orderStatusCount: IOrderStatusCount[];
}) => {
  const { statuses } = useOrderStatuses();
  const can = useCan();
  const canSeeHoldFollowUp = can(PERMISSIONS.ORDER.HOLD_FOLLOWUPS);

  const tabs = useMemo(() => {
    const map: Record<string, string> = { all: "All" };
    statuses.forEach((s) => {
      map[s.slug] = s.label;
      // Keep the historical position of the hold_follow_up pseudo-tab
      // (it is a follow-up-date filter view, not a status — plan §2.2).
      if (s.slug === "hold") {
        map["hold_follow_up"] = "Hold Follow Up";
      }
    });
    // Fallback if the registry has not resolved yet: still show the pseudo-tab
    if (!map["hold_follow_up"]) map["hold_follow_up"] = "Hold Follow Up";
    if (!canSeeHoldFollowUp) delete map["hold_follow_up"];
    // Statuses this role may not see (ORDER_VIEW_STATUS_*) get no tab
    for (const key of Object.keys(map)) {
      if (key !== "all" && !canViewOrderStatus(key, can)) delete map[key];
    }
    return map;
  }, [statuses, canSeeHoldFollowUp, can]);

  const keys = Object.keys(tabs);
  const ref = useOrderQueryStore((s) => s.query.ref);
  const setQuery = useOrderQueryStore((s) => s.setQuery);

  // ⚡ Convert counts array → map for O(1) lookup
  const countMap = useMemo(() => {
    const map: Record<string, number> = {};
    orderStatusCount.forEach((s) => {
      map[s.order_status] = s.count;
    });
    return map;
  }, [orderStatusCount]);

  // Total for "all". The hold_follow_up entry is a subset of "hold", not a
  // status of its own, so adding it would count those orders twice.
  const totalCount = useMemo(
    () =>
      orderStatusCount.reduce(
        (sum, s) => (s.order_status === "hold_follow_up" ? sum : sum + s.count),
        0,
      ),
    [orderStatusCount]
  );

  // Note: Default ref is now handled by FilterComponent initialization
  // This prevents conflicts between URL params and default setting

  const handleClick = (key: string) => {
    // If navigating away from hold_follow_up, clear hold follow up specific filters
    if (ref === "hold_follow_up" && key !== "hold_follow_up") {
      setQuery({
        ref: key,
        holdFollowUpFrom: "",
        holdFollowUpTo: "",
      });
    } else {
      setQuery({ ref: key });
    }
  };

  return (
    <div className="flex flex-wrap gap-2 w-full mb-0 items-center justify-start ">
      {keys.map((key) => {
        const label = tabs[key];
        const count = key === "all" ? totalCount : countMap[key] ?? 0;

        return (
          <Button
            key={key}
            variant={ref === key ? "default" : "outline"}
            onClick={() => handleClick(key)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap `}
          >
            {label} {count !== undefined && count !== 0 ? `(${count})` : ""}
          </Button>
        );
      })}
    </div>
  );
};

export default OrderStatusButtons;
