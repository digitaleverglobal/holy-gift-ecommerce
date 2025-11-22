"use client";
import { Button } from "@/components/ui/button";
import React, { useMemo } from "react";
import { orderStatus } from "../../orders/utils/constant";
import { useCODChangeQueryStore } from "../utils/cod-change-query-store";
import { IOrderStatusCount } from "../../orders/types";

const CODChangeStatusButtons = ({
  orderStatusCount,
}: {
  orderStatusCount: IOrderStatusCount[];
}) => {
  const keys = Object.keys({ all: "All", ...orderStatus });
  const ref = useCODChangeQueryStore((s) => s.query.ref);
  const setQuery = useCODChangeQueryStore((s) => s.setQuery);

  // ⚡ Convert counts array → map for O(1) lookup
  const countMap = useMemo(() => {
    const map: Record<string, number> = {};
    orderStatusCount.forEach((s) => {
      map[s.order_status] = s.count;
    });
    return map;
  }, [orderStatusCount]);

  // Calculate total for "all"
  const totalCount = useMemo(
    () => orderStatusCount.reduce((sum, s) => sum + s.count, 0),
    [orderStatusCount]
  );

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
        const label = { all: "All", ...orderStatus }[
          key as keyof typeof orderStatus
        ];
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

export default CODChangeStatusButtons;
