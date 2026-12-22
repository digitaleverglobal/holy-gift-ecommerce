"use client";

import React, { useEffect, useState } from "react";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import { SelectComboWithSearch } from "./SelectWithSearch";
import { MultiSelect } from "./MultiSelect";
import { ReusableSelect } from "./ReusableSelect";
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
  allCourierUnlinkStatus,
  allPaymentStatus,
  allRewardTypes,
} from "../utils/constant";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { useCan } from "@/hook/useCan";
import { canViewOrderStatus } from "@/features/admin/permission/lib/orderStatusVisibility";
import { FacebookTrackingFilter } from "./FacebookTrackingFilter";
import { thanasByCity } from "@/features/client/product/lib/bangladesh-locations";
import { DistrictSelect } from "@/components/ui/district-select";
import {
  getDefaultFilters,
  useOrderQueryStore,
} from "@/features/admin/order-management/orders/utils/order-query-store";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { IOrderSelectorProps, OrderDetailsProps } from "../types";
import UtilButtons from "./UtilButtons";

// Helper function to get today's default dates
// Helper function to convert date to UTC ISO string
// This ensures dates sent to server are in proper UTC format (with 'Z' suffix)
// to avoid timezone mismatch between client (Bangladesh UTC+6) and server (UTC)
const toUTCISOString = (date: Date): string => {
  // Use standard Date.toISOString() which returns UTC time with 'Z' suffix
  // This ensures the server interprets the date correctly regardless of server timezone
  return date.toISOString();
};

// Helper function to get today's default dates - FULL 24 HOURS
const getTodayHoldFollowUpDates = () => {
  const today = new Date();
  const from = new Date(today);
  from.setHours(0, 0, 0, 0); // 00:00:00 AM (start of day)

  const to = new Date(today);
  to.setHours(23, 59, 59, 999); // 23:59:59.999 PM (end of day)

  return {
    from: toUTCISOString(from),
    to: toUTCISOString(to),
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
    limit: params.get("limit") ? Number(params.get("limit")) : 10, // Add limit parsing
    query: params.get("query") || "", // Add query parsing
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
    courierUnlinkStatus: params.get("courierUnlinkStatus") || "",
    paymentStatus: params.get("paymentStatus") || "",
    courierCharged: params.get("courierCharged") || "",
    website: params.get("website") || "",
    printStatus: params.get("printStatus") || "",
    district: params.get("district") || "",
    duplicateOrder: params.get("duplicateOrder") === "true",
    holdFollowUpFrom: params.get("holdFollowUpFrom") || "",
    holdFollowUpTo: params.get("holdFollowUpTo") || "",
    // Add these new fields
    noteAddedAtFrom: params.get("noteAddedAtFrom") || "",
    noteAddedAtTo: params.get("noteAddedAtTo") || "",
    // Order amount filters
    orderAmountMin: params.get("orderAmountMin") || "",
    orderAmountMax: params.get("orderAmountMax") || "",
    // Progress filter
    progressStatus: params.get("progressStatus") || "",
    // Order status added at filter
    orderStatusAddedAtFrom: params.get("orderStatusAddedAtFrom") || "",
    confirmedAtFrom: params.get("confirmedAtFrom") || "",
    confirmedAtTo: params.get("confirmedAtTo") || "",
    orderStatusAddedAtTo: params.get("orderStatusAddedAtTo") || "",
    // Customer level filter
    customerLevel: params.get("customerLevel") || "",
    // Thana filter
    thana: params.get("thana") || "",
    // Facebook Ad Tracking filters
    fbAdAccountId: params.get("fbAdAccountId") || "",
    fbCampaignId: params.get("fbCampaignId") || "",
    fbAdsetId: params.get("fbAdsetId") || "",
    fbAdId: params.get("fbAdId") || "",
    // Sell type filter
    sellType: params.get("sellType") || "",
    // 🎁 Spin & Win reward filter
    rewardType: params.get("rewardType") || "",
  };
};

// Progress status options
const allProgressStatus = [
  { label: "All", value: "all" },
  { label: "Need Action", value: "need-action" },
  { label: "Normal", value: "normal" },
  { label: "Poor (10+ hours)", value: "poor" },
];

// Customer level options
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

/** Same params regardless of order, e.g. "a=1&b=2" and "?b=2&a=1". */
const sameParams = (a: string, b: string) => {
  const left = new URLSearchParams(a);
  const right = new URLSearchParams(b);
  left.sort();
  right.sort();
  return left.toString() === right.toString();
};

const FilterComponent = ({
  employee,
  allProductOptions,
  allOrderTag,
  allOrderSources,
  data,
  queryString,
  startNavigation = (navigate) => navigate(),
}: {
  employee: IOrderSelectorProps[];
  allProductOptions: IOrderSelectorProps[];
  allOrderTag: IOrderSelectorProps[];
  allOrderSources: IOrderSelectorProps[];
  data: OrderDetailsProps[];
  queryString?: any;
  /** Runs the URL update in the page's transition (see OrderPage). */
  startNavigation?: React.TransitionStartFunction;
}) => {
  const { query, setQuery, initializeQuery } = useOrderQueryStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Registry-driven status dropdown (built-ins + custom statuses)
  const { statuses: registryStatuses } = useOrderStatuses();
  // Statuses this role may not see (ORDER_VIEW_STATUS_*) are not offered
  const can = useCan();

  console.log("data in filter component:", data);

  // Local state for debounced amount inputs
  const [localAmountMin, setLocalAmountMin] = useState("");
  const [localAmountMax, setLocalAmountMax] = useState("");

  // Track if we're in the initial load to prevent immediate navigation
  const [isInitializing, setIsInitializing] = React.useState(true);

  // State for available thanas based on selected district
  const [availableThanas, setAvailableThanas] = useState<
    { value: string; label: string }[]
  >([]);

  // Auto-set Hold Follow Up dates when ref changes to "hold_follow_up"
  useEffect(() => {
    if (query.ref === "hold_follow_up") {
      // Check if hold follow up dates are not already set
      if (!query.holdFollowUpFrom || !query.holdFollowUpTo) {
        const { from, to } = getTodayHoldFollowUpDates();
        setQuery({
          holdFollowUpFrom: from,
          holdFollowUpTo: to,
        });
      }
    }
  }, [query.ref, query.holdFollowUpFrom, query.holdFollowUpTo, setQuery]);

  // On mount, initialize from URL
  useEffect(() => {
    const params = searchParams;
    if (params) {
      const initial = parseQueryParams(params);
      initializeQuery(initial);

      // If ref is "hold_follow_up" but no hold dates in URL, set defaults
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
    // Mark initialization as complete
    setIsInitializing(false);
  }, [searchParams, initializeQuery, setQuery]);

  // Initialize local amount values from query
  useEffect(() => {
    setLocalAmountMin(query.orderAmountMin || "");
    setLocalAmountMax(query.orderAmountMax || "");
  }, [query.orderAmountMin, query.orderAmountMax]);

  // Debounced effect for amount min
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localAmountMin !== (query.orderAmountMin || "")) {
        updateQuery({ orderAmountMin: localAmountMin });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localAmountMin]);

  // Debounced effect for amount max
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localAmountMax !== (query.orderAmountMax || "")) {
        updateQuery({ orderAmountMax: localAmountMax });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localAmountMax]);

  // When query changes, update URL (but not during initial load)
  useEffect(() => {
    // Skip navigation during initial load
    if (isInitializing) return;

    const str = buildQueryString(query);
    // Re-syncing the store from the URL also lands here; replacing with the
    // same params would only re-render the page on the server again.
    if (sameParams(str, window.location.search)) return;
    // Use replace to update URL without reload and without adding to history on every change
    startNavigation(() => router.replace(`?${str}`, { scroll: false }));
  }, [query, router, isInitializing, startNavigation]);

  // Update available thanas when district changes
  useEffect(() => {
    if (query.district && query.district !== "All District") {
      const thanas = thanasByCity[query.district] || [];
      setAvailableThanas([
        { value: "", label: "All Thana" },
        ...thanas.map((thana) => ({ value: thana, label: thana })),
      ]);

      // Reset thana selection if current thana is not available in new district
      if (query.thana && !thanas.includes(query.thana)) {
        updateQuery({ thana: "" });
      }
    } else {
      setAvailableThanas([]);
      // Clear thana when no district is selected or "All District" is selected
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
    <div className="relative">
      <Accordion
        type="single"
        collapsible
        className="w-full space-y-2 border-1 rounded-lg mb-2 bg-white/60  backdrop-blur-xs transition-all duration-300 ease-in-out"
      >
        <AccordionItem
          value="arfat"
          className="border rounded-lg  transition-all duration-300 ease-in-out overflow-hidden"
        >
          <AccordionTrigger className="text-left pr-4 bg-gradient-to-b rounded-none from-white to-amber-50 hover:no-underline hover:text-primary transition-all duration-300 ease-in-out cursor-pointer">
            <div className="flex items-start gap-3 w-full ">
              <div className="flex-1 flex items-center gap-2">
                <p className="font-medium pl-4">Filters</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="border-t pt-2 pb-4 px-4  transition-all duration-300 ease-in-out">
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
                  const defaults = getDefaultFilters();
                  // getDefaultFilters() fills the created-at range with the last
                  // 30 days, so "Clear All" would put that range back. Clear it.
                  initializeQuery({ ...defaults, from: "", to: "" });
                }}
                type="button"
                variant="link"
              >
                Clear All Filters
              </Button>
            </div>
            {/* All filters */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {/* Order Created at */}
              <div>
                <h5 className="mb-1">Order Created At</h5>
                <DatePickerWithRange
                  date={{
                    from: query.from ? new Date(query.from) : undefined,
                    to: query.to ? new Date(query.to) : undefined,
                  }}
                  setDate={(data) => {
                    if (data?.from && data?.to) {
                      const from = new Date(data.from);
                      from.setHours(0, 0, 0, 0); // Start of day

                      const to = new Date(data.to);
                      to.setHours(23, 59, 59, 999); // End of day

                      updateQuery({
                        from: toUTCISOString(from),
                        to: toUTCISOString(to),
                      });
                    } else {
                      updateQuery({
                        from: data?.from ? toUTCISOString(data.from) : "",
                        to: data?.to ? toUTCISOString(data.to) : "",
                      });
                    }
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
                    if (data?.from && data?.to) {
                      const from = new Date(data.from);
                      from.setHours(0, 0, 0, 0); // Start of day

                      const to = new Date(data.to);
                      to.setHours(23, 59, 59, 999); // End of day

                      updateQuery({
                        courierSubmittedAtFrom: toUTCISOString(from),
                        courierSubmittedAtTo: toUTCISOString(to),
                      });
                    } else {
                      updateQuery({
                        courierSubmittedAtFrom: data?.from
                          ? toUTCISOString(data.from)
                          : "",
                        courierSubmittedAtTo: data?.to
                          ? toUTCISOString(data.to)
                          : "",
                      });
                    }
                  }}
                  buttonClassName="w-full"
                  className="w-full"
                />
              </div>

              {/* Employee */}
              <div>
                <h5 className="mb-1">Employee</h5>
                <SelectComboWithSearch
                  options={[
                    { value: "unassigned", label: "Not Assigned" },
                    ...employee,
                  ]}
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

              {/* Status */}
              {searchParams && searchParams.get("ref") !== "all" && (
                <div>
                  <h5 className="mb-1">Status</h5>
                  <ReusableSelect
                    options={[
                      { label: "All", value: "all" },
                      ...registryStatuses
                        .filter((s) => canViewOrderStatus(s.slug, can))
                        .map((s) => ({
                        label: s.label,
                        value: s.slug,
                      })),
                    ]}
                    value={query.ref}
                    className="w-full"
                    onChange={(data) => {
                      updateQuery({ ref: data });
                      // Auto-set hold follow up dates when switching to hold_follow_up
                      if (data === "hold_follow_up") {
                        const { from, to } = getTodayHoldFollowUpDates();
                        updateQuery({
                          holdFollowUpFrom: from,
                          holdFollowUpTo: to,
                        });
                      }
                    }}
                    placeholder="Select Status"
                  />
                </div>
              )}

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

              {/* Courier Success Rate */}
              <div>
                <h5 className="mb-1">Courier Success Rate</h5>
                <ReusableSelect
                  options={allCourierSuccessRate}
                  placeholder="Select Success Rate"
                  value={query.courierSuccessRate}
                  onChange={(data) => updateQuery({ courierSuccessRate: data })}
                  className="w-full"
                />
              </div>

              {/* Courier Charged */}
              <div>
                <h5 className="mb-1">Courier Charged</h5>
                <ReusableSelect
                  options={allCourierCharged}
                  placeholder="Select if Charged"
                  value={query.courierCharged}
                  onChange={(data) => updateQuery({ courierCharged: data })}
                  className="w-full"
                />
              </div>

              {/* Product */}
              <div>
                <h5 className="mb-1">Select Product</h5>
                <MultiSelect
                  options={allProductOptions}
                  value={query.productIds}
                  onChange={(data) => updateQuery({ productIds: data })}
                  placeholder="Select Products"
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

              {/* Print Status */}
              <div>
                <h5 className="mb-1">Print Status</h5>
                <ReusableSelect
                  options={[
                    { label: "All", value: "all" },
                    { label: "Printed", value: "printed" },
                    { label: "Not Printed", value: "not_printed" },
                  ]}
                  placeholder="Select Print Status"
                  value={query.printStatus || "all"}
                  onChange={(data) =>
                    updateQuery({
                      printStatus: data === "all" ? undefined : data,
                    })
                  }
                  className="w-full"
                />
              </div>

              {/* Courier Unlink Status */}
              <div>
                <h5 className="mb-1">Courier Unlink Status</h5>
                <ReusableSelect
                  options={allCourierUnlinkStatus}
                  placeholder="Select Courier Unlink Status"
                  value={query.courierUnlinkStatus || "all"}
                  onChange={(data) =>
                    updateQuery({
                      courierUnlinkStatus: data === "all" ? "" : data,
                    })
                  }
                  className="w-full"
                />
              </div>

              {/* Note added at */}
              <div>
                <h5 className="mb-1">Note Added at</h5>
                <DatePickerWithRange
                  date={{
                    from: query.noteAddedAtFrom
                      ? new Date(query.noteAddedAtFrom)
                      : undefined,
                    to: query.noteAddedAtTo
                      ? new Date(query.noteAddedAtTo)
                      : undefined,
                  }}
                  setDate={(data) => {
                    if (data?.from && data?.to) {
                      const from = new Date(data.from);
                      from.setHours(0, 0, 0, 0); // Start of day

                      const to = new Date(data.to);
                      to.setHours(23, 59, 59, 999); // End of day

                      updateQuery({
                        noteAddedAtFrom: toUTCISOString(from),
                        noteAddedAtTo: toUTCISOString(to),
                      });
                    } else {
                      updateQuery({
                        noteAddedAtFrom: data?.from
                          ? toUTCISOString(data.from)
                          : "",
                        noteAddedAtTo: data?.to
                          ? toUTCISOString(data.to)
                          : "",
                      });
                    }
                  }}
                  buttonClassName="w-full"
                  className="w-full"
                />
              </div>

              {/* Hold Follow Up - Show when ref is "hold_follow_up" */}
              {isHoldFollowUp && (
                <div>
                  <h5>Hold Follow Up</h5>
                  <DatePickerWithRange
                    date={{
                      from: query.holdFollowUpFrom
                        ? new Date(query.holdFollowUpFrom)
                        : undefined,
                      to: query.holdFollowUpTo
                        ? new Date(query.holdFollowUpTo)
                        : undefined,
                    }}
                    setDate={(data) => {
                      if (data?.from && data?.to) {
                        const from = new Date(data.from);
                        from.setHours(0, 0, 0, 0); // Start of day

                        const to = new Date(data.to);
                        to.setHours(23, 59, 59, 999); // End of day

                        updateQuery({
                          holdFollowUpFrom: toUTCISOString(from),
                          holdFollowUpTo: toUTCISOString(to),
                        });
                      } else {
                        updateQuery({
                          holdFollowUpFrom: data?.from
                            ? toUTCISOString(data.from)
                            : "",
                          holdFollowUpTo: data?.to
                            ? toUTCISOString(data.to)
                            : "",
                        });
                      }
                    }}
                    buttonClassName="w-full"
                    className="w-full"
                  />
                </div>
              )}

              {/* Confirmed Created At */}
              <div>
                <h5 className="mb-1">Confirmed Created At</h5>
                <DatePickerWithRange
                  date={{
                    from: query.confirmedAtFrom
                      ? new Date(query.confirmedAtFrom)
                      : undefined,
                    to: query.confirmedAtTo
                      ? new Date(query.confirmedAtTo)
                      : undefined,
                  }}
                  setDate={(data) => {
                    if (data?.from && data?.to) {
                      const from = new Date(data.from);
                      from.setHours(0, 0, 0, 0); // Start of day

                      const to = new Date(data.to);
                      to.setHours(23, 59, 59, 999); // End of day

                      updateQuery({
                        confirmedAtFrom: toUTCISOString(from),
                        confirmedAtTo: toUTCISOString(to),
                      });
                    } else {
                      updateQuery({
                        confirmedAtFrom: data?.from
                          ? toUTCISOString(data.from)
                          : "",
                        confirmedAtTo: data?.to ? toUTCISOString(data.to) : "",
                      });
                    }
                  }}
                  buttonClassName="w-full"
                  className="w-full"
                />
              </div>

              {/* Order Status Added At */}
              <div>
                <h5 className="mb-1">Order Status Added At</h5>
                <DatePickerWithRange
                  date={{
                    from: query.orderStatusAddedAtFrom
                      ? new Date(query.orderStatusAddedAtFrom)
                      : undefined,
                    to: query.orderStatusAddedAtTo
                      ? new Date(query.orderStatusAddedAtTo)
                      : undefined,
                  }}
                  setDate={(data) => {
                    if (data?.from && data?.to) {
                      const from = new Date(data.from);
                      from.setHours(0, 0, 0, 0); // Start of day

                      const to = new Date(data.to);
                      to.setHours(23, 59, 59, 999); // End of day

                      updateQuery({
                        orderStatusAddedAtFrom: toUTCISOString(from),
                        orderStatusAddedAtTo: toUTCISOString(to),
                      });
                    } else {
                      updateQuery({
                        orderStatusAddedAtFrom: data?.from
                          ? toUTCISOString(data.from)
                          : "",
                        orderStatusAddedAtTo: data?.to
                          ? toUTCISOString(data.to)
                          : "",
                      });
                    }
                  }}
                  buttonClassName="w-full"
                  className="w-full"
                />
              </div>

              {/* Order Amount Min */}
              <div>
                <h5 className="mb-1">Min Amount</h5>
                <Input
                  type="number"
                  placeholder="Enter minimum amount"
                  value={localAmountMin}
                  onChange={(e) => setLocalAmountMin(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Order Amount Max */}
              <div>
                <h5 className="mb-1">Max Amount</h5>
                <Input
                  type="number"
                  placeholder="Enter maximum amount"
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
                  placeholder="Select Progress Status"
                  value={query.progressStatus || "all"}
                  onChange={(data) =>
                    updateQuery({ progressStatus: data === "all" ? "" : data })
                  }
                  className="w-full"
                />
              </div>

              {/* Facebook Ad Tracking */}
              <FacebookTrackingFilter />

              {/* Sell Type Filter */}
              <div>
                <h5 className="mb-1">Sell Type</h5>
                <ReusableSelect
                  options={[
                    { label: "All", value: "all" },
                    { label: "Bump", value: "bump" },
                    { label: "Cross", value: "cross" },
                  ]}
                  placeholder="Select Sell Type"
                  value={query.sellType || "all"}
                  onChange={(data) =>
                    updateQuery({ sellType: data === "all" ? "" : data })
                  }
                  className="w-full"
                />
              </div>

              {/* 🎁 Order Source / Reward Filter */}
              <div>
                <h5 className="mb-1">Order Source / Reward</h5>
                <ReusableSelect
                  options={allRewardTypes}
                  placeholder="Select Reward Type"
                  value={query.rewardType || "all"}
                  onChange={(data) =>
                    updateQuery({ rewardType: data === "all" ? "" : data })
                  }
                  className="w-full"
                />
              </div>
            </div>
            <UtilButtons data={data} queryString={queryString} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default FilterComponent;
