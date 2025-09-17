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
import { Calendar, Filter, RotateCcw, Search } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";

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

interface CustomerFiltersProps {
  filters: {
    search: string;
    phone: string;
    customerType: string;
    courierSuccessRate: string;
    tag: string;
    district: string;
    minOrders: string;
    maxOrders: string;
    minOrderAmount: string;
    maxOrderAmount: string;
    createdDateRange?: DateRange;
    lastOrderDateRange?: DateRange;
  };
  onFiltersChange: (filters: any) => void;
  onReset: () => void;
}

export function CustomerFilters({
  filters,
  onFiltersChange,
  onReset,
}: CustomerFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Local state for search inputs to provide immediate UI feedback
  const [searchInput, setSearchInput] = useState(filters.search);
  const [phoneInput, setPhoneInput] = useState(filters.phone);
  const [minOrderAmountInput, setMinOrderAmountInput] = useState(
    filters.minOrderAmount
  );
  const [maxOrderAmountInput, setMaxOrderAmountInput] = useState(
    filters.maxOrderAmount
  );
  const [districtInput, setDistrictInput] = useState(filters.district);

  // Debounce the search inputs
  const debouncedSearch = useDebounce(searchInput, 500);
  const debouncedPhone = useDebounce(phoneInput, 500);
  const debouncedMinOrderAmount = useDebounce(minOrderAmountInput, 500);
  const debouncedMaxOrderAmount = useDebounce(maxOrderAmountInput, 500);
  const debouncedDistrict = useDebounce(districtInput, 500);

  // Update filters when debounced values change
  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      onFiltersChange({ ...filters, search: debouncedSearch });
    }
  }, [debouncedSearch, filters, onFiltersChange]);

  useEffect(() => {
    if (debouncedPhone !== filters.phone) {
      onFiltersChange({ ...filters, phone: debouncedPhone });
    }
  }, [debouncedPhone, filters, onFiltersChange]);

  useEffect(() => {
    if (debouncedMinOrderAmount !== filters.minOrderAmount) {
      onFiltersChange({ ...filters, minOrderAmount: debouncedMinOrderAmount });
    }
  }, [debouncedMinOrderAmount, filters, onFiltersChange]);

  useEffect(() => {
    if (debouncedMaxOrderAmount !== filters.maxOrderAmount) {
      onFiltersChange({ ...filters, maxOrderAmount: debouncedMaxOrderAmount });
    }
  }, [debouncedMaxOrderAmount, filters, onFiltersChange]);

  useEffect(() => {
    if (debouncedDistrict !== filters.district) {
      onFiltersChange({ ...filters, district: debouncedDistrict });
    }
  }, [debouncedDistrict, filters, onFiltersChange]);

  // Sync local state when filters change from external source (like reset)
  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    setPhoneInput(filters.phone);
  }, [filters.phone]);

  useEffect(() => {
    setMinOrderAmountInput(filters.minOrderAmount);
  }, [filters.minOrderAmount]);

  useEffect(() => {
    setMaxOrderAmountInput(filters.maxOrderAmount);
  }, [filters.maxOrderAmount]);

  useEffect(() => {
    setDistrictInput(filters.district);
  }, [filters.district]);

  const updateFilter = (key: string, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const updateDateRange = (key: string, range: DateRange | undefined) => {
    onFiltersChange({ ...filters, [key]: range });
  };

  const getActiveFiltersCount = () => {
    const filtersToCheck = {
      ...filters,
      search: searchInput, // Use local input for immediate feedback
      phone: phoneInput, // Use local input for immediate feedback
    };

    const activeFilters = Object.entries(filtersToCheck).filter(
      ([key, value]) => {
        if (key.includes("DateRange")) {
          return value && (value as DateRange)?.from;
        }
        return value && value !== "" && value !== "all";
      }
    );
    return activeFilters.length;
  };

  const activeFiltersCount = getActiveFiltersCount();

  const courierSuccessRateOptions = [
    { label: "All", value: "all" },
    { label: "100%", value: "100" },
    { label: "> 90%", value: "gt_90" },
    { label: "> 80%", value: "gt_80" },
    { label: "> 70%", value: "gt_70" },
    { label: "> 60%", value: "gt_60" },
    { label: "> 50%", value: "gt_50" },
    { label: "> 40%", value: "gt_40" },
    { label: "> 30%", value: "gt_30" },
    { label: "> 20%", value: "gt_20" },
    { label: "> 10%", value: "gt_10" },
  ];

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
            <label className="text-sm font-medium">Search Customer</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Customer Name"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Phone Search */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Phone Number</label>
            <Input
              placeholder="Exact phone match"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
          </div>

          {/* Customer Type */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Customer Type</label>
            <Select
              value={filters.customerType}
              onValueChange={(value) => updateFilter("customerType", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Customers</SelectItem>
                <SelectItem value="repeat">Repeat Customers</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Success Rate */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Success Rate</label>
            <Select
              value={filters.courierSuccessRate}
              onValueChange={(value) =>
                updateFilter("courierSuccessRate", value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select rate" />
              </SelectTrigger>
              <SelectContent>
                {courierSuccessRateOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isExpanded && (
            <>
              {/* Created Date Range */}
              <div className="space-y-2 w-full">
                <label className="text-sm font-medium">Customer Created</label>
                <DatePickerWithRange
                  date={filters.createdDateRange}
                  setDate={(range) =>
                    updateDateRange("createdDateRange", range)
                  }
                />
              </div>

              {/* Last Order Date Range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Last Order Date</label>
                <DatePickerWithRange
                  date={filters.lastOrderDateRange}
                  setDate={(range) =>
                    updateDateRange("lastOrderDateRange", range)
                  }
                />
              </div>

              {/* Order Count Range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Min Orders</label>
                <Input
                  type="number"
                  placeholder="e.g., 5"
                  value={filters.minOrders}
                  onChange={(e) => updateFilter("minOrders", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Max Orders</label>
                <Input
                  type="number"
                  placeholder="e.g., 50"
                  value={filters.maxOrders}
                  onChange={(e) => updateFilter("maxOrders", e.target.value)}
                />
              </div>

              {/* Order Amount Range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Min Order Amount</label>
                <Input
                  type="number"
                  placeholder="e.g., 1000"
                  value={minOrderAmountInput}
                  onChange={(e) => setMinOrderAmountInput(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Max Order Amount</label>
                <Input
                  type="number"
                  placeholder="e.g., 10000"
                  value={maxOrderAmountInput}
                  onChange={(e) => setMaxOrderAmountInput(e.target.value)}
                />
              </div>

              {/* District */}
              <div className="space-y-2">
                <label className="text-sm font-medium">District</label>
                <Input
                  placeholder="e.g., Dhaka"
                  value={districtInput}
                  onChange={(e) => setDistrictInput(e.target.value)}
                />
              </div>

              {/* Tag */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Tag</label>
                <Select
                  value={filters.tag}
                  onValueChange={(value) => updateFilter("tag", value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select tag" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Tags</SelectItem>
                    <SelectItem value="no_tag">No Tag</SelectItem>
                    {/* Add dynamic tags here if available */}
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
                phone: phoneInput, // Show current input values
              }).map(([key, value]) => {
                if (key.includes("DateRange")) {
                  const dateRange = value as DateRange;
                  if (dateRange?.from) {
                    return (
                      <Badge
                        key={key}
                        variant="outline"
                        className="flex items-center gap-1"
                      >
                        {key
                          .replace("DateRange", "")
                          .replace(/([A-Z])/g, " $1")
                          .trim()}
                        :{dateRange.from.toLocaleDateString()} -{" "}
                        {(dateRange.to || dateRange.from).toLocaleDateString()}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto p-0 ml-1"
                          onClick={() => updateDateRange(key, undefined)}
                        >
                          ×
                        </Button>
                      </Badge>
                    );
                  }
                } else if (value && value !== "" && value !== "all") {
                  const handleClearFilter = () => {
                    if (key === "search") {
                      setSearchInput("");
                    } else if (key === "phone") {
                      setPhoneInput("");
                    } else {
                      updateFilter(
                        key,
                        key.includes("Type") || key.includes("Rate")
                          ? "all"
                          : ""
                      );
                    }
                  };

                  return (
                    <Badge
                      key={key}
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      {key.replace(/([A-Z])/g, " $1").trim()}:{" "}
                      {typeof value === "string" ? value : ""}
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
