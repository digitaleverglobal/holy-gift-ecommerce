"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Filter, RotateCcw, Search } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import type { PreOrderFilters } from "../types/preOrder.types";

// Custom hook for debouncing values
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface PreOrderFiltersProps {
  filters: PreOrderFilters;
  onFiltersChange: (filters: PreOrderFilters) => void;
  onReset: () => void;
  orderSources: Array<{ _id: string; name: string }>;
  orderTags: Array<{ _id: string; name: string }>;
  admins: Array<{ _id: string; name: string }>;
}

export function PreOrderFilters({
  filters,
  onFiltersChange,
  onReset,
  orderSources,
  orderTags,
  admins,
}: PreOrderFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Local state for search inputs to provide immediate UI feedback
  const [searchInput, setSearchInput] = useState(filters.search);
  const [minOrderCountInput, setMinOrderCountInput] = useState(
    filters.min_order_count
  );

  // Debounce the search inputs
  const debouncedSearch = useDebounce(searchInput, 500);
  const debouncedMinOrderCount = useDebounce(minOrderCountInput, 500);

  // Update filters when debounced values change
  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      onFiltersChange({ ...filters, search: debouncedSearch });
    }
  }, [debouncedSearch, filters, onFiltersChange]);

  useEffect(() => {
    if (debouncedMinOrderCount !== filters.min_order_count) {
      onFiltersChange({ ...filters, min_order_count: debouncedMinOrderCount });
    }
  }, [debouncedMinOrderCount, filters, onFiltersChange]);

  // Sync local state when filters change from external source (like reset)
  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    setMinOrderCountInput(filters.min_order_count);
  }, [filters.min_order_count]);

  const updateFilter = (key: string, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const updateDateRange = (key: string, range: DateRange | undefined) => {
    const updatedFilters = { ...filters };

    if (!range || !range.from) {
      // Clear the date range
      if (key === "createdDateRange") {
        updatedFilters.created_from = "";
        updatedFilters.created_to = "";
      } else if (key === "confirmedDateRange") {
        updatedFilters.confirmed_from = "";
        updatedFilters.confirmed_to = "";
      } else if (key === "followupDateRange") {
        updatedFilters.followup_from = "";
        updatedFilters.followup_to = "";
      }
      onFiltersChange(updatedFilters);
      return;
    }

    // Set proper time boundaries like incomes page
    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);

    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);

    if (key === "createdDateRange") {
      updatedFilters.created_from = startDate.toISOString();
      updatedFilters.created_to = endDate.toISOString();
    } else if (key === "confirmedDateRange") {
      updatedFilters.confirmed_from = startDate.toISOString();
      updatedFilters.confirmed_to = endDate.toISOString();
    } else if (key === "followupDateRange") {
      updatedFilters.followup_from = startDate.toISOString();
      updatedFilters.followup_to = endDate.toISOString();
    }

    onFiltersChange(updatedFilters);
  };

  const getDateRange = (key: string): DateRange | undefined => {
    let startDateStr = "";
    let endDateStr = "";

    if (key === "createdDateRange") {
      startDateStr = filters.created_from;
      endDateStr = filters.created_to;
    } else if (key === "confirmedDateRange") {
      startDateStr = filters.confirmed_from;
      endDateStr = filters.confirmed_to;
    } else if (key === "followupDateRange") {
      startDateStr = filters.followup_from;
      endDateStr = filters.followup_to;
    }

    if (startDateStr && endDateStr) {
      const from = new Date(startDateStr);
      const to = new Date(endDateStr);
      // Ensure dates are valid (following incomes page pattern)
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }

    return undefined;
  };

  const getActiveFiltersCount = () => {
    const filtersToCheck = {
      ...filters,
      search: searchInput, // Use local input for immediate feedback
      min_order_count: minOrderCountInput, // Use local input for immediate feedback
    };

    const activeFilters = Object.entries(filtersToCheck).filter(
      ([key, value]) => {
        if (key.includes("_from") || key.includes("_to")) {
          return false; // Skip individual date fields, count date ranges separately
        }
        return value && value !== "" && value !== "all";
      }
    );

    // Count date ranges separately
    let dateRangeCount = 0;
    if (filters.created_from && filters.created_to) dateRangeCount++;
    if (filters.confirmed_from && filters.confirmed_to) dateRangeCount++;
    if (filters.followup_from && filters.followup_to) dateRangeCount++;

    return activeFilters.length + dateRangeCount;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold">Filters</h3>
            </div>
            {activeFiltersCount > 0 && (
              <Badge variant="secondary">{activeFiltersCount} active</Badge>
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
      </CardHeader>
      <CardContent>
        <div
          className={`grid gap-4 transition-all duration-300 ${
            isExpanded
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {/* Search */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Search Pre-Order</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Phone, name, invoice ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Followup Status</label>
            <Select
              value={filters.followup_status || "all"}
              onValueChange={(value) =>
                updateFilter("followup_status", value === "all" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">🟡 Pending</SelectItem>
                <SelectItem value="contacted">🔵 Contacted</SelectItem>
                <SelectItem value="closed">🟢 Closed</SelectItem>
                <SelectItem value="lost">🔴 Lost</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Star Lead */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Lead Type</label>
            <Select
              value={filters.is_star_lead || "all"}
              onValueChange={(value) =>
                updateFilter("is_star_lead", value === "all" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="true">⭐ Star Lead</SelectItem>
                <SelectItem value="false">Regular Lead</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Assigned To */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Assigned To</label>
            <Select
              value={filters.assigned_to || "all"}
              onValueChange={(value) =>
                updateFilter("assigned_to", value === "all" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All employees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All employees</SelectItem>
                {admins.map((admin) => (
                  <SelectItem key={admin._id} value={admin._id}>
                    {admin.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isExpanded && (
            <>
              {/* Created Date Range */}
              <div className="space-y-2 w-full">
                <label className="text-sm font-medium">
                  Created Date Range
                </label>
                <DatePickerWithRange
                  date={getDateRange("createdDateRange")}
                  setDate={(range) =>
                    updateDateRange("createdDateRange", range)
                  }
                />
              </div>

              {/* Confirmed Date Range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Confirmed Date Range
                </label>
                <DatePickerWithRange
                  date={getDateRange("confirmedDateRange")}
                  setDate={(range) =>
                    updateDateRange("confirmedDateRange", range)
                  }
                />
              </div>

              {/* Followup Date Range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Followup Date Range
                </label>
                <DatePickerWithRange
                  date={getDateRange("followupDateRange")}
                  setDate={(range) =>
                    updateDateRange("followupDateRange", range)
                  }
                />
              </div>

              {/* Min Order Count */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Min Order Count</label>
                <Input
                  type="number"
                  placeholder="e.g., 5"
                  value={minOrderCountInput}
                  onChange={(e) => setMinOrderCountInput(e.target.value)}
                />
              </div>

              {/* Order Source */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Order Source</label>
                <Select
                  value={filters.order_source || "all"}
                  onValueChange={(value) =>
                    updateFilter("order_source", value === "all" ? "" : value)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="All sources" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All sources</SelectItem>
                    {orderSources.map((source) => (
                      <SelectItem key={source._id} value={source._id}>
                        {source.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Order Tag */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Order Tag</label>
                <Select
                  value={filters.order_tag || "all"}
                  onValueChange={(value) =>
                    updateFilter("order_tag", value === "all" ? "" : value)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="All tags" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All tags</SelectItem>
                    <SelectItem value="none">No tag</SelectItem>
                    {orderTags.map((tag) => (
                      <SelectItem key={tag._id} value={tag._id}>
                        {tag.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        {/* Active Filters Display */}
        {activeFiltersCount > 0 && (
          <div className="mt-6 pt-4 border-t">
            <div className="text-sm font-medium text-gray-700 mb-2">
              Active Filters:
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries({
                ...filters,
                search: searchInput, // Show current input values
                min_order_count: minOrderCountInput, // Show current input values
              }).map(([key, value]) => {
                // Handle date ranges
                if (
                  key === "created_from" &&
                  filters.created_from &&
                  filters.created_to
                ) {
                  return (
                    <Badge
                      key="createdDateRange"
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      Created:{" "}
                      {new Date(filters.created_from).toLocaleDateString()} -{" "}
                      {new Date(filters.created_to).toLocaleDateString()}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-1"
                        onClick={() =>
                          updateDateRange("createdDateRange", undefined)
                        }
                      >
                        ×
                      </Button>
                    </Badge>
                  );
                } else if (
                  key === "confirmed_from" &&
                  filters.confirmed_from &&
                  filters.confirmed_to
                ) {
                  return (
                    <Badge
                      key="confirmedDateRange"
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      Confirmed:{" "}
                      {new Date(filters.confirmed_from).toLocaleDateString()} -{" "}
                      {new Date(filters.confirmed_to).toLocaleDateString()}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-1"
                        onClick={() =>
                          updateDateRange("confirmedDateRange", undefined)
                        }
                      >
                        ×
                      </Button>
                    </Badge>
                  );
                } else if (
                  key === "followup_from" &&
                  filters.followup_from &&
                  filters.followup_to
                ) {
                  return (
                    <Badge
                      key="followupDateRange"
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      Followup:{" "}
                      {new Date(filters.followup_from).toLocaleDateString()} -{" "}
                      {new Date(filters.followup_to).toLocaleDateString()}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-1"
                        onClick={() =>
                          updateDateRange("followupDateRange", undefined)
                        }
                      >
                        ×
                      </Button>
                    </Badge>
                  );
                } else if (
                  value &&
                  value !== "" &&
                  value !== "all" &&
                  !key.includes("_from") &&
                  !key.includes("_to")
                ) {
                  const handleClearFilter = () => {
                    if (key === "search") {
                      setSearchInput("");
                    } else if (key === "min_order_count") {
                      setMinOrderCountInput("");
                    } else {
                      updateFilter(key, "");
                    }
                  };

                  return (
                    <Badge
                      key={key}
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      {key
                        .replace(/([A-Z])/g, " $1")
                        .replace(/_/g, " ")
                        .trim()}
                      : {typeof value === "string" ? value : ""}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-1"
                        onClick={handleClearFilter}
                      >
                        ×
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
