"use client";
import { Button } from "@/components/ui/button";
import React, { useEffect } from "react";
import { orderStatus } from "../utils/constant";
import { useOrderQueryStore } from "../utils/order-query-store";

const OrderStatusButtons = () => {
  const keys = Object.keys({ all: "All", ...orderStatus });
  const ref = useOrderQueryStore((s) => s.query.ref);
  const setQuery = useOrderQueryStore((s) => s.setQuery);

  // Set default ref to first key if not set
  useEffect(() => {
    if (!ref && keys.length > 0) {
      setQuery({ ref: keys[0] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, keys]);

  const handleClick = (key: string) => {
    setQuery({ ref: key });
  };

  return (
    <div className="flex flex-wrap gap-3 w-full mb-4 items-center justify-start">
      {keys.map((key) => (
        <Button
          key={key}
          variant={ref === key ? "default" : "outline"}
          onClick={() => handleClick(key)}
        >
          {{ all: "All", ...orderStatus }[key as keyof typeof orderStatus]}
        </Button>
      ))}
    </div>
  );
};

export default OrderStatusButtons;
