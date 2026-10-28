"use client";

import React, { useEffect, useState } from "react";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import { SelectComboWithSearch } from "../../orders/components/SelectWithSearch";
import { MultiSelect } from "../../orders/components/MultiSelect";
import { ReusableSelect } from "../../orders/components/ReusableSelect";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import {
  allCourier,
  allCourierCharged,
  allCourierStatus,
  allCourierSuccessRate,
  allPaymentStatus,
  allStatus,
} from "../../orders/utils/constant";
import { thanasByCity } from "@/features/client/product/lib/bangladesh-locations";
import { DistrictSelect } from "@/components/ui/district-select";
import {
  getCODChangeDefaultFilters,
  useCODChangeQueryStore,
} from "../utils/cod-change-query-store";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { IOrderSelectorProps, OrderDetailsProps } from "../../orders/types";

const getTodayHoldFollowUpDates = () => {
  const today = new Date();
  const from = new Date(today);
  from.setHours(0, 0, 0, 0);

  const to = new Date(today);
  to.setHours(23, 59, 59, 999);

  return {
    from: from.toISOString(),
    to: to.toISOString(),
  };
};

const parseQueryParams = (params: URLSearchParams) => {
  const getArray = (key: string) => {
    const val = params.get(key);
    if (!val) return [];
    return val.split(",").filter(Boolean);
  };
  return {
    ref: params.get("ref") || "all",
    from: params.get("from") || "",
    to: params.get("to") || "",
    page: params.get("page") ? Number(params.get("page")) : 1,
    limit: params.get("limit") ? Number(params.get("limit")) : 10,
    query: params.get("query") || "",
    status: getArray("status"),
    employeeAction: params.get("employeeAction") || "",
    orderSource: getArray("orderSource"),
    orderTag: getArray("orderTag"),
    orderCourier: params.get("orderCourier") || "",
    courierSubmittedAtFrom: params.get("courierSubmittedAtFrom") || "",
    courierSubmittedAtTo: params.get("courierSubmittedAtTo") || "",
    employee: params.get("employee") || "",
    courierStatus: getArray("courierStatus"),
    productIds: getArray("productIds"),
    courierSuccessRate: params.get("courierSuccessRate") || "",
    paymentStatus: params.get("paymentStatus") || "",
    courierCharged: params.get("courierCharged") || "",
    website: params.get("website") || "",
    printStatus: params.get("printStatus") || "",
    district: params.get("district") || "",
    duplicateOrder: params.get("duplicateOrder") === "true",
    holdFollowUpFrom: params.get("holdFollowUpFrom") || "",
    holdFollowUpTo: params.get("holdFollowUpTo") || "",
    noteAddedAtFrom: params.get("noteAddedAtFrom") || "",
    noteAddedAtTo: params.get("noteAddedAtTo") || "",
    orderAmountMin: params.get("orderAmountMin") || "",
    orderAmountMax: params.get("orderAmountMax") || "",
    progressStatus: params.get("progressStatus") || "",
    orderStatusAddedAtFrom: params.get("orderStatusAddedAtFrom") || "",
    orderStatusAddedAtTo: params.get("orderStatusAddedAtTo") || "",
    customerLevel: params.get("customerLevel") || "",
    thana: params.get("thana") || "",
  };
};

const allProgressStatus = [
  { label: "All", value: "all" },
  { label: "Need Action", value: "need-action" },
  { label: "Normal", value: "normal" },
  { label: "Poor (10+ hours)", value: "poor" },
];

const allCustomerLevels = [
  { label: "All Levels", value: "all" },
  { label: "⭐ New (0 completed)", value: "0" },
  { label: "👤 Regular (1 completed)", value: "1" },
  { label: "🥈 Silver (2-5 completed)", value: "2" },
  { label: "🥇 Gold (6-10 completed)", value: "3" },
  { label: "💎 Platinum (11+ completed)", value: "4" },
  { label: "⚠️ Fraud (0 completed, 3+ cancelled)", value: "-1" },
];

const buildQueryString = (query: any) => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      if (value.length > 0) params.set(key, value.join(","));
    } else if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString();
};

const CODChangeFilterComponent = ({
  employee,
  allProductOptions,
  allOrderTag,
  allOrderSources,
  data,
}: {
  employee: IOrderSelectorProps[];
  allProductOptions: IOrderSelectorProps[];
  allOrderTag: IOrderSelectorProps[];
  allOrderSources: IOrderSelectorProps[];
  data: OrderDetailsProps[];
}) => {
  const { query, setQuery, initializeQuery } = useCODChangeQueryStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [localAmountMin, setLocalAmountMin] = useState("");
  const [localAmountMax, setLocalAmountMax] = useState("");
  const [isInitializing, setIsInitializing] = React.useState(true);
  const [availableThanas, setAvailableThanas] = useState<
    { value: string; label: string }[]
  >([]);

  useEffect(() => {
    if (query.ref === "hold_follow_up") {
      if (!query.holdFollowUpFrom || !query.holdFollowUpTo) {
        const { from, to } = getTodayHoldFollowUpDates();
        setQuery({
          holdFollowUpFrom: from,
          holdFollowUpTo: to,
        });
      }
    }
  }, [query.ref, query.holdFollowUpFrom, query.holdFollowUpTo, setQuery]);

  useEffect(() => {
    const params = searchParams;
    if (params) {
      const initial = parseQueryParams(params);
      initializeQuery(initial);

      if (
        initial.ref === "hold_follow_up" &&
        (!initial.holdFollowUpFrom || !initial.holdFollowUpTo)
      ) {
        const { from, to } = getTodayHoldFollowUpDates();
        setQuery({
          holdFollowUpFrom: from,
          holdFollowUpTo: to,
        });
      }
    }
    setIsInitializing(false);
  }, [searchParams, initializeQuery, setQuery]);

  useEffect(() => {
    setLocalAmountMin(query.orderAmountMin || "");
    setLocalAmountMax(query.orderAmountMax || "");
  }, [query.orderAmountMin, query.orderAmountMax]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localAmountMin !== (query.orderAmountMin || "")) {
        updateQuery({ orderAmountMin: localAmountMin });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localAmountMin]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localAmountMax !== (query.orderAmountMax || "")) {
        updateQuery({ orderAmountMax: localAmountMax });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localAmountMax]);

  useEffect(() => {
    if (isInitializing) return;

    const str = buildQueryString(query);
    router.push(`?${str}`, { scroll: false });
    router.refresh();
  }, [query, router, isInitializing]);

  useEffect(() => {
    if (query.district && query.district !== "All District") {
      const thanas = thanasByCity[query.district] || [];
      setAvailableThanas([
        { value: "", label: "All Thana" },
        ...thanas.map((thana) => ({ value: thana, label: thana })),
      ]);

      if (query.thana && !thanas.includes(query.thana)) {
        updateQuery({ thana: "" });
      }
    } else {
      setAvailableThanas([]);
      if (query.thana) {
        updateQuery({ thana: "" });
      }
    }
  }, [query.district, query.thana]);

  const updateQuery = (updates: Partial<typeof query>) => {
    setQuery(updates);
  };

  const isHoldFollowUp = query.ref === "hold_follow_up";

  return (
    <div>
      <Accordion
        type="single"
        collapsible
        className="w-full space-y-2 border-1 rounded-lg mb-2 bg-white/60 backdrop-blur-xs transition-all duration-300 ease-in-out"
      >
        <AccordionItem
          value="filters"
          className="border rounded-lg transition-all duration-300 ease-in-out overflow-hidden"
        >
          <AccordionTrigger className="text-left pr-4 bg-gradient-to-b rounded-none from-white to-amber-50 hover:no-underline hover:text-primary transition-all duration-300 ease-in-out cursor-pointer">
            <div className="flex items-start gap-3 w-full">
              <div className="flex-1 flex items-center gap-2">
                <p className="font-medium pl-4">COD Change Filters</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="border-t pt-2 pb-4 px-4 transition-all duration-300 ease-in-out">
            <div className="mb-4 flex items-center gap-3 justify-end">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={query.duplicateOrder || false}
                  onCheckedChange={(value) =>
                    updateQuery({
                      duplicateOrder: value === true ? true : false,
                    })
                  }
                  aria-label="Duplicate Orders"
                />
                <label htmlFor="duplicateOrder" className="text-sm font-medium">
                  Duplicate Orders
                </label>
              </div>
              <Button
                onClick={() => {
                  const defaults = getCODChangeDefaultFilters();
                  initializeQuery(defaults);
                }}
                type="button"
                variant="link"
              >
                Clear All Filters
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {/* Order Created At */}
              <div>
                <h5 className="mb-1">Order Created At</h5>
                <DatePickerWithRange
                  date={{
                    from: query.from ? new Date(query.from) : undefined,
                    to: query.to ? new Date(query.to) : undefined,
                  }}
                  setDate={(data) => {
                    updateQuery({
                      from: data?.from || "",
                      to: data?.to || "",
                    });
                  }}
                  className="w-full"
                  buttonClassName="w-full"
                />
              </div>

              {/* Courier Submitted At */}
              <div>
                <h5 className="mb-1">Courier Submitted At</h5>
                <DatePickerWithRange
                  date={{
                    from: query.courierSubmittedAtFrom
                      ? new Date(query.courierSubmittedAtFrom)
                      : undefined,
                    to: query.courierSubmittedAtTo
                      ? new Date(query.courierSubmittedAtTo)
                      : undefined,
                  }}
                  setDate={(data) => {
                    updateQuery({
                      courierSubmittedAtFrom: data?.from || "",
                      courierSubmittedAtTo: data?.to || "",
                    });
                  }}
                  buttonClassName="w-full"
                  className="w-full"
                />
              </div>

              {/* Employee */}
              <div>
                <h5 className="mb-1">Employee</h5>
                <SelectComboWithSearch
                  options={employee}
                  placeholder="Select an Employee"
                  value={query.employee || undefined}
                  onChange={(data) => updateQuery({ employee: data })}
                />
              </div>

              {/* Customer Level */}
              <div>
                <h5 className="mb-1">Customer Level</h5>
                <ReusableSelect
                  options={allCustomerLevels}
                  placeholder="Select Customer Level"
                  value={query.customerLevel || "all"}
                  onChange={(data) =>
                    updateQuery({ customerLevel: data === "all" ? "" : data })
                  }
                  className="w-full"
                />
              </div>

              {/* Order Source */}
              <div>
                <h5 className="mb-1">Order Source</h5>
                <MultiSelect
                  options={allOrderSources}
                  value={query.orderSource}
                  onChange={(data) => updateQuery({ orderSource: data })}
                  placeholder="Select Order Sources"
                />
              </div>

              {/* Order Tag */}
              <div>
                <h5 className="mb-1">Order Tag</h5>
                <MultiSelect
                  options={allOrderTag}
                  value={query.orderTag}
                  onChange={(data) => updateQuery({ orderTag: data })}
                  placeholder="Select Order Tags"
                />
              </div>

              {/* Courier */}
              <div>
                <h5 className="mb-1">Courier</h5>
                <ReusableSelect
                  options={allCourier}
                  placeholder="Select a Courier"
                  value={query.orderCourier}
                  onChange={(data) => updateQuery({ orderCourier: data })}
                  className="w-full"
                />
              </div>

              {/* Courier Status */}
              <div>
                <h5 className="mb-1">Courier Status</h5>
                <MultiSelect
                  options={allCourierStatus}
                  value={query.courierStatus}
                  onChange={(data) => updateQuery({ courierStatus: data })}
                  placeholder="Select Courier Status"
                />
              </div>

              {/* District */}
              <div>
                <h5 className="mb-1">District</h5>
                <DistrictSelect
                  value={query.district}
                  onChange={(data) => updateQuery({ district: data })}
                  allowAll
                  allValue="All District"
                  allLabel="All District"
                />
              </div>

              {/* Thana */}
              <div>
                <h5 className="mb-1">Thana</h5>
                <ReusableSelect
                  options={availableThanas}
                  placeholder={
                    query.district && query.district !== "All District"
                      ? "Select Thana"
                      : "Select District First"
                  }
                  value={query.thana}
                  onChange={(data) => updateQuery({ thana: data })}
                  className="w-full"
                  disabled={
                    !query.district || query.district === "All District"
                  }
                />
              </div>

              {/* Payment Status */}
              <div>
                <h5 className="mb-1">Payment Status</h5>
                <ReusableSelect
                  options={allPaymentStatus}
                  placeholder="Select Payment Status"
                  value={query.paymentStatus}
                  onChange={(data) => updateQuery({ paymentStatus: data })}
                  className="w-full"
                />
              </div>

              {/* Order Amount Min */}
              <div>
                <h5 className="mb-1">Min Order Amount</h5>
                <Input
                  type="number"
                  placeholder="Min Amount"
                  value={localAmountMin}
                  onChange={(e) => setLocalAmountMin(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Order Amount Max */}
              <div>
                <h5 className="mb-1">Max Order Amount</h5>
                <Input
                  type="number"
                  placeholder="Max Amount"
                  value={localAmountMax}
                  onChange={(e) => setLocalAmountMax(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Progress Status */}
              <div>
                <h5 className="mb-1">Progress Status</h5>
                <ReusableSelect
                  options={allProgressStatus}
                  placeholder="Select Progress"
                  value={query.progressStatus || "all"}
                  onChange={(data) =>
                    updateQuery({ progressStatus: data === "all" ? "" : data })
                  }
                  className="w-full"
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default CODChangeFilterComponent;
