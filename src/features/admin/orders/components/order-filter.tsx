"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Filter, RotateCcw } from "lucide-react";
import { OrderFilters } from "../types/order";
import { TimeRangeFilter } from "../../customers/components/filter-components/time-range-filter";
import { DropdownFilter } from "../../customers/components/filter-components/dropdown-filter";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import {
  courierChargedOptions,
  couriers,
  courierStatuses,
  courierSuccessRates,
  districts,
  employeeActions,
  employees,
  orderStatuses,
  orderTags,
  paymentStatuses,
  printStatuses,
  products,
  websites,
} from "../data/order";
import { InputFilter } from "../../customers/components/filter-components/input-filter";

interface OrderFiltersProps {
  filters: OrderFilters;
  onFiltersChange: (filters: OrderFilters) => void;
  onReset: () => void;
}

export function OrderFilter({
  filters,
  onFiltersChange,
  onReset,
}: OrderFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const updateFilter = (key: keyof OrderFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const updateDateRange = (
    key:
      | "orderCreatedDateRange"
      | "courierSubmittedDateRange"
      | "statusAddedDateRange"
      | "noteAddedDateRange",
    range: any
  ) => {
    onFiltersChange({
      ...filters,
      [key]: range,
    });
  };

  const getActiveFiltersCount = () => {
    const regularFilters = Object.entries(filters).filter(
      ([key, value]) =>
        value &&
        value !== "all" &&
        value !== "max" &&
        value !== "" &&
        !key.includes("DateRange")
    ).length;

    // Count active date ranges
    const dateRangeFilters = [
      filters.orderCreatedDateRange,
      filters.courierSubmittedDateRange,
      filters.statusAddedDateRange,
      filters.noteAddedDateRange,
    ].filter((range) => range?.from).length;

    return regularFilters + dateRangeFilters;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">
                Order Filters
              </h3>
            </div>
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFiltersCount} active
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onReset}
              className="flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? "Collapse" : "Expand"}
            </Button>
          </div>
        </div>

        <div
          className={`grid gap-4 transition-all duration-300 ${
            isExpanded
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Order Created At
            </label>
            <DatePickerWithRange
              date={filters.orderCreatedDateRange}
              setDate={(range) =>
                updateDateRange("orderCreatedDateRange", range)
              }
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Courier Submitted At
            </label>
            <DatePickerWithRange
              date={filters.courierSubmittedDateRange}
              setDate={(range) =>
                updateDateRange("courierSubmittedDateRange", range)
              }
              className="w-full"
            />
          </div>

          <DropdownFilter
            label="Status"
            value={filters.status}
            onChange={(value) => updateFilter("status", value)}
            options={orderStatuses}
          />

          <DropdownFilter
            label="Employee"
            value={filters.employee}
            onChange={(value) => updateFilter("employee", value)}
            options={employees}
          />

          {isExpanded && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Status Added At
                </label>
                <DatePickerWithRange
                  date={filters.statusAddedDateRange}
                  setDate={(range) =>
                    updateDateRange("statusAddedDateRange", range)
                  }
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Note Added At
                </label>
                <DatePickerWithRange
                  date={filters.noteAddedDateRange}
                  setDate={(range) =>
                    updateDateRange("noteAddedDateRange", range)
                  }
                  className="w-full"
                />
              </div>

              <DropdownFilter
                label="Employee Action"
                value={filters.employeeAction}
                onChange={(value) => updateFilter("employeeAction", value)}
                options={employeeActions}
              />

              <InputFilter
                label="Order Source"
                value={filters.orderSource}
                onChange={(value) => updateFilter("orderSource", value)}
                placeholder="Search order source..."
              />

              <DropdownFilter
                label="Order Tag"
                value={filters.orderTag}
                onChange={(value) => updateFilter("orderTag", value)}
                options={orderTags}
              />

              <DropdownFilter
                label="Courier"
                value={filters.courier}
                onChange={(value) => updateFilter("courier", value)}
                options={couriers}
              />

              <DropdownFilter
                label="Courier Status"
                value={filters.courierStatus}
                onChange={(value) => updateFilter("courierStatus", value)}
                options={courierStatuses}
              />

              <DropdownFilter
                label="Courier Success Rate"
                value={filters.courierSuccessRate}
                onChange={(value) => updateFilter("courierSuccessRate", value)}
                options={courierSuccessRates.map((rate) => rate.label)}
              />

              <DropdownFilter
                label="Courier Charged"
                value={filters.courierCharged}
                onChange={(value) => updateFilter("courierCharged", value)}
                options={courierChargedOptions}
              />

              <DropdownFilter
                label="Product"
                value={filters.productList}
                onChange={(value) => updateFilter("productList", value)}
                options={products}
              />

              <DropdownFilter
                label="District"
                value={filters.district}
                onChange={(value) => updateFilter("district", value)}
                options={districts}
              />

              <DropdownFilter
                label="Payment Status"
                value={filters.paymentStatus}
                onChange={(value) => updateFilter("paymentStatus", value)}
                options={paymentStatuses}
              />

              <DropdownFilter
                label="Website"
                value={filters.website}
                onChange={(value) => updateFilter("website", value)}
                options={websites}
              />

              <DropdownFilter
                label="Print Status"
                value={filters.printStatus}
                onChange={(value) => updateFilter("printStatus", value)}
                options={printStatuses}
              />
            </>
          )}
        </div>

        {activeFiltersCount > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex flex-wrap gap-2">
              {Object.entries(filters).map(([key, value]) => {
                // Handle regular filter values
                if (
                  value &&
                  value !== "all" &&
                  value !== "max" &&
                  value !== "" &&
                  !key.includes("DateRange")
                ) {
                  return (
                    <Badge
                      key={key}
                      variant="secondary"
                      className="flex items-center gap-1 px-3 py-1"
                    >
                      <span className="text-xs font-medium">
                        {key
                          .replace(/([A-Z])/g, " $1")
                          .replace(/^./, (str) => str.toUpperCase())}
                        : {value}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-1 hover:bg-transparent"
                        onClick={() =>
                          updateFilter(
                            key as keyof OrderFilters,
                            key.includes("Status") || key.includes("employee")
                              ? "all"
                              : "max"
                          )
                        }
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  );
                }

                // Handle date range filters
                if (
                  key.includes("DateRange") &&
                  value &&
                  (value as any)?.from
                ) {
                  const dateRange = value as any;
                  const dateLabel = key
                    .replace("DateRange", "")
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (str) => str.toUpperCase());

                  const dateText = dateRange.to
                    ? `${dateRange.from.toLocaleDateString()} - ${dateRange.to.toLocaleDateString()}`
                    : dateRange.from.toLocaleDateString();

                  return (
                    <Badge
                      key={key}
                      variant="secondary"
                      className="flex items-center gap-1 px-3 py-1"
                    >
                      <span className="text-xs font-medium">
                        {dateLabel}: {dateText}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-1 hover:bg-transparent"
                        onClick={() =>
                          updateDateRange(
                            key as
                              | "orderCreatedDateRange"
                              | "courierSubmittedDateRange"
                              | "statusAddedDateRange"
                              | "noteAddedDateRange",
                            undefined
                          )
                        }
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  );
                }

                return null;
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
