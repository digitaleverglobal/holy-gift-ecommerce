"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Filter, RotateCcw } from "lucide-react";
import { TimeRangeFilter } from "./filter-components/time-range-filter";
import { DropdownFilter } from "./filter-components/dropdown-filter";
import { InputFilter } from "./filter-components/input-filter";

import { DateRange } from "react-day-picker";
import { FilterOptions } from "../types/customer";
import {
  courierSuccessRates,
  districts,
  orderStatuses,
  products,
  tags,
} from "../data/customer";

interface CustomerFiltersProps {
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  onReset: () => void;
}

export function CustomerFilters({
  filters,
  onFiltersChange,
  onReset,
}: CustomerFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const updateFilter = (key: keyof FilterOptions, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const updateDateRange = (
    key:
      | "customerCreateDateRange"
      | "lastOrderDateRange"
      | "orderCountDateRange",
    range: DateRange | undefined
  ) => {
    onFiltersChange({
      ...filters,
      [key]: range,
    });
  };

  const getActiveFiltersCount = () => {
    return Object.entries(filters).filter(
      ([key, value]) =>
        value &&
        value !== "all" &&
        value !== "max" &&
        value !== "" &&
        !key.includes("DateRange")
    ).length;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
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
          <TimeRangeFilter
            label="Customer Create Time"
            value={filters.customerCreateTime}
            onChange={(value) => updateFilter("customerCreateTime", value)}
            dateRange={filters.customerCreateDateRange}
            onDateRangeChange={(range) =>
              updateDateRange("customerCreateDateRange", range)
            }
          />

          <TimeRangeFilter
            label="Last Order Range"
            value={filters.lastOrderRange}
            onChange={(value) => updateFilter("lastOrderRange", value)}
            dateRange={filters.lastOrderDateRange}
            onDateRangeChange={(range) =>
              updateDateRange("lastOrderDateRange", range)
            }
          />

          <TimeRangeFilter
            label="Order Count Range"
            value={filters.orderCountRange}
            onChange={(value) => updateFilter("orderCountRange", value)}
            dateRange={filters.orderCountDateRange}
            onDateRangeChange={(range) =>
              updateDateRange("orderCountDateRange", range)
            }
          />

          <InputFilter
            label="Minimum Orders"
            value={filters.minimumOrders}
            onChange={(value) => updateFilter("minimumOrders", value)}
            placeholder="e.g., 5"
            type="number"
          />

          {isExpanded && (
            <>
              <DropdownFilter
                label="Order Status"
                value={filters.orderStatus}
                onChange={(value) => updateFilter("orderStatus", value)}
                options={orderStatuses}
              />

              <DropdownFilter
                label="Product"
                value={filters.productList}
                onChange={(value) => updateFilter("productList", value)}
                options={products}
              />

              <DropdownFilter
                label="Courier Success Rate"
                value={filters.courierSuccessRate}
                onChange={(value) => updateFilter("courierSuccessRate", value)}
                options={courierSuccessRates.map((rate) => rate.label)}
              />

              <DropdownFilter
                label="Customer Type"
                value={filters.customerType}
                onChange={(value) => updateFilter("customerType", value)}
                options={["All", "New", "Repeated"]}
              />

              <DropdownFilter
                label="Tag"
                value={filters.tag}
                onChange={(value) => updateFilter("tag", value)}
                options={tags}
              />

              <DropdownFilter
                label="District"
                value={filters.district}
                onChange={(value) => updateFilter("district", value)}
                options={districts}
              />

              <InputFilter
                label="Min Order Amount"
                value={filters.orderAmountMin}
                onChange={(value) => updateFilter("orderAmountMin", value)}
                placeholder="e.g., 1000"
                type="number"
              />

              <InputFilter
                label="Search Customer"
                value={filters.orderRelation}
                onChange={(value) => updateFilter("orderRelation", value)}
                placeholder="Customer ID or Mobile"
              />
            </>
          )}
        </div>

        {activeFiltersCount > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex flex-wrap gap-2">
              {Object.entries(filters).map(([key, value]) => {
                if (
                  value &&
                  value !== "all" &&
                  value !== "max" &&
                  value !== ""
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
                            key as keyof FilterOptions,
                            key.includes("Type") || key.includes("Status")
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
                return null;
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
