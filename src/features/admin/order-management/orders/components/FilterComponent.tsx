"use client";
// Helper to get default filter values
const getDefaultFilters = () => {
  const now = new Date();
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - 29); // last 30 days including today
  const toStr = to.toISOString().slice(0, 10) + " 23:59:59";
  const fromStr = from.toISOString().slice(0, 10) + " 00:00:00";
  return {
    ref: "",
    from: fromStr,
    to: toStr,
    page: 1,
    status: [],
    employeeAction: "",
    orderSource: [],
    orderTag: [],
    orderCourier: allCourier.length ? allCourier[0].value : "",
    courierSubmittedAtFrom: fromStr,
    courierSubmittedAtTo: toStr,
    employee: "",
    courierStatus: [],
    productSlugs: [],
    courierSuccessRate: allCourierSuccessRate.length
      ? allCourierSuccessRate[0].value
      : "",
    paymentStatus: allPaymentStatus.length ? allPaymentStatus[0].value : "",
    courierCharged: allCourierCharged.length ? allCourierCharged[0].value : "",
    website: allWebsites.length ? allWebsites[0].value : "",
    printStatus: "",
    district: allDistricts.length ? allDistricts[0].value : "",
  };
};

import React, { useEffect } from "react";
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
import {
  allCourier,
  allCourierCharged,
  allCourierStatus,
  allCourierSuccessRate,
  allDistricts,
  allEmployees,
  allOrderSouces,
  allOrderTag,
  allPaymentStatus,
  allProductOptions,
  allStatus,
  allWebsites,
} from "../utils/constant";
import { useOrderQueryStore } from "@/features/admin/order-management/orders/utils/order-query-store";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

// State is now managed by zustand store

const parseQueryParams = (params: URLSearchParams) => {
  // Helper to parse query params into state
  const getArray = (key: string) => {
    const val = params.get(key);
    if (!val) return [];
    return val.split(",").filter(Boolean);
  };
  return {
    ref: params.get("ref") || "",
    from: params.get("from") || "",
    to: params.get("to") || "",
    page: params.get("page") ? Number(params.get("page")) : 1,
    status: getArray("status"),
    employeeAction: params.get("employeeAction") || "",
    orderSource: getArray("orderSource"),
    orderTag: getArray("orderTag"),
    orderCourier: params.get("orderCourier") || "",
    courierSubmittedAtFrom: params.get("courierSubmittedAtFrom") || "",
    courierSubmittedAtTo: params.get("courierSubmittedAtTo") || "",
    employee: params.get("employee") || "",
    courierStatus: getArray("courierStatus"),
    productSlugs: getArray("productSlugs"),
    courierSuccessRate: params.get("courierSuccessRate") || "",
    paymentStatus: params.get("paymentStatus") || "",
    courierCharged: params.get("courierCharged") || "",
    website: params.get("website") || "",
    printStatus: params.get("printStatus") || "",
    district: params.get("district") || "",
    duplicateOrder: params.get("duplicateOrder") === "true",
  };
};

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

const FilterComponent = () => {
  const { query, setQuery, initializeQuery } = useOrderQueryStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  // On mount, initialize from URL
  useEffect(() => {
    const params = searchParams;
    if (params) {
      const initial = parseQueryParams(params);
      initializeQuery(initial);
    }
    // eslint-disable-next-line
  }, []);

  // When query changes, update URL
  useEffect(() => {
    const str = buildQueryString(query);
    router.replace(`?${str}`);
    // eslint-disable-next-line
  }, [query]);

  const updateQuery = (updates: Partial<typeof query>) => {
    setQuery(updates);
  };

  return (
    <div>
      <Accordion
        type="single"
        collapsible
        className="w-full space-y-2 border-1 rounded-lg mb-2"
      >
        <AccordionItem value="arfat" className="border rounded-lg px-4">
          <AccordionTrigger className="text-left hover:no-underline hover:text-primary transition-colors">
            <div className="flex items-start gap-3 w-full">
              <div className="flex-1 flex items-center gap-2">
                <p className="font-medium">Filters</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="text-muted-foreground pt-2 pb-4">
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
                // className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium border border-gray-300"
                onClick={() => {
                  const defaults = getDefaultFilters();
                  initializeQuery(defaults);
                }}
                type="button"
              >
                Clear All Filters
              </Button>
            </div>
            {/* All filters */}
            <div className="grid grid-cols-4 gap-3">
              {/* Order Created at */}
              <div>
                <h5>Order Created At</h5>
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
                <h5>Courier Submitted At</h5>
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
                <h5>Employee</h5>
                <SelectComboWithSearch
                  options={allEmployees}
                  placeholder="Select an Employee"
                  value={query.employee}
                  onChange={(data) => updateQuery({ employee: data })}
                />
              </div>

              {/* Status */}
              <div>
                <h5>Status</h5>
                <MultiSelect
                  options={allStatus}
                  value={query.status}
                  onChange={(data) => updateQuery({ status: data })}
                  placeholder="Select Statuses"
                />
              </div>

              {/* Order Source */}
              <div>
                <h5>Order Source</h5>
                <MultiSelect
                  options={allOrderSouces}
                  value={query.orderSource}
                  onChange={(data) => updateQuery({ orderSource: data })}
                  placeholder="Select Order Sources"
                />
              </div>

              {/* Order Tag */}
              <div>
                <h5>Order Tag</h5>
                <MultiSelect
                  options={allOrderTag}
                  value={query.orderTag}
                  onChange={(data) => updateQuery({ orderTag: data })}
                  placeholder="Select Order Tags"
                />
              </div>

              {/* Courier */}
              <div>
                <h5>Courier</h5>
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
                <h5>Courier Status</h5>
                <MultiSelect
                  options={allCourierStatus}
                  value={query.courierStatus}
                  onChange={(data) => updateQuery({ courierStatus: data })}
                  placeholder="Select Courier Status"
                />
              </div>

              {/* Courier Success Rate */}
              <div>
                <h5>Courier Success Rate</h5>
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
                <h5>Courier Charged</h5>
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
                <h5>Select Product</h5>
                <MultiSelect
                  options={allProductOptions}
                  value={query.productSlugs}
                  onChange={(data) => updateQuery({ productSlugs: data })}
                  placeholder="Select Products"
                />
              </div>

              {/* District */}
              <div>
                <h5>District</h5>
                <ReusableSelect
                  options={allDistricts}
                  placeholder="Select District"
                  value={query.district}
                  onChange={(data) => updateQuery({ district: data })}
                  className="w-full"
                />
              </div>

              {/* Payment Status */}
              <div>
                <h5>Payment Status</h5>
                <ReusableSelect
                  options={allPaymentStatus}
                  placeholder="Select Payment Status"
                  value={query.paymentStatus}
                  onChange={(data) => updateQuery({ paymentStatus: data })}
                  className="w-full"
                />
              </div>

              {/* Website */}
              {/* <div>
                <h5>Website</h5>
                <ReusableSelect
                  options={allWebsites}
                  placeholder="Select Website"
                  value={query.website}
                  onChange={(data) => updateQuery({ website: data })}
                  className="w-full"
                />
              </div> */}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default FilterComponent;
