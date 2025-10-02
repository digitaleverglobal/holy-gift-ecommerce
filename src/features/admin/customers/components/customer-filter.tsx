"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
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
import { districts, getCustomerLevelTitle } from "../utils/customer";

interface CustomerFiltersProps {
  filters: {
    search: string;
    phone: string;
    courierSuccessRate: string;
    tag: string;
    district: string;
    level: string;
    minOrders: string;
    maxOrders: string;
    minOrderAmount: string;
    maxOrderAmount: string;
    createdDateRange?: DateRange;
    lastOrderDateRange?: DateRange;
  };
  onFiltersChange: (filters: any) => void;
  onReset: () => void;
  customerTags: Array<{ _id: string; name: string }>;
}

export function CustomerFilters({
  filters,
  onFiltersChange,
  onReset,
  customerTags,
}: CustomerFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Use ref to store latest filters to avoid dependency issues
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // Timeout refs for debouncing
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const phoneTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const minAmountTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxAmountTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Local state for search inputs to provide immediate UI feedback
  const [searchInput, setSearchInput] = useState(filters.search);
  const [phoneInput, setPhoneInput] = useState(filters.phone);
  const [minOrderAmountInput, setMinOrderAmountInput] = useState(
    filters.minOrderAmount
  );
  const [maxOrderAmountInput, setMaxOrderAmountInput] = useState(
    filters.maxOrderAmount
  );

  // Custom debouncing with timeout cleanup
  const debounceFilterUpdate = useCallback(
    (
      key: string,
      value: string,
      delay: number,
      timeoutRef: React.MutableRefObject<NodeJS.Timeout | null>
    ) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        onFiltersChange({ ...filtersRef.current, [key]: value });
      }, delay);
    },
    [onFiltersChange]
  );

  // Handle search input changes with debouncing
  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchInput(value);
      debounceFilterUpdate("search", value, 300, searchTimeoutRef);
    },
    [debounceFilterUpdate]
  );

  const handlePhoneChange = useCallback(
    (value: string) => {
      setPhoneInput(value);
      debounceFilterUpdate("phone", value, 300, phoneTimeoutRef);
    },
    [debounceFilterUpdate]
  );

  const handleMinAmountChange = useCallback(
    (value: string) => {
      setMinOrderAmountInput(value);
      debounceFilterUpdate("minOrderAmount", value, 500, minAmountTimeoutRef);
    },
    [debounceFilterUpdate]
  );

  const handleMaxAmountChange = useCallback(
    (value: string) => {
      setMaxOrderAmountInput(value);
      debounceFilterUpdate("maxOrderAmount", value, 500, maxAmountTimeoutRef);
    },
    [debounceFilterUpdate]
  );

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (phoneTimeoutRef.current) clearTimeout(phoneTimeoutRef.current);
      if (minAmountTimeoutRef.current)
        clearTimeout(minAmountTimeoutRef.current);
      if (maxAmountTimeoutRef.current)
        clearTimeout(maxAmountTimeoutRef.current);
    };
  }, []);

  // Sync local state when filters change from external source (like reset)
  useEffect(() => {
    if (filters.search !== searchInput) {
      setSearchInput(filters.search);
    }
  }, [filters.search]);

  useEffect(() => {
    if (filters.phone !== phoneInput) {
      setPhoneInput(filters.phone);
    }
  }, [filters.phone]);

  useEffect(() => {
    if (filters.minOrderAmount !== minOrderAmountInput) {
      setMinOrderAmountInput(filters.minOrderAmount);
    }
  }, [filters.minOrderAmount]);

  useEffect(() => {
    if (filters.maxOrderAmount !== maxOrderAmountInput) {
      setMaxOrderAmountInput(filters.maxOrderAmount);
    }
  }, [filters.maxOrderAmount]);

  const updateFilter = useCallback(
    (key: string, value: string) => {
      onFiltersChange({ ...filtersRef.current, [key]: value });
    },
    [onFiltersChange]
  );

  const updateDateRange = useCallback(
    (key: string, range: DateRange | undefined) => {
      onFiltersChange({ ...filtersRef.current, [key]: range });
    },
    [onFiltersChange]
  );

  const activeFiltersCount = useMemo(() => {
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
  }, [filters, searchInput, phoneInput]);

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
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Phone Search */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Phone Number</label>
            <Input
              placeholder="Search phone number"
              value={phoneInput}
              onChange={(e) => handlePhoneChange(e.target.value)}
            />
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
          {/* Level */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Customer Level</label>
            <Select
              value={filters.level || "all"}
              onValueChange={(value) =>
                updateFilter("level", value === "all" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="0">💫 No Level</SelectItem>
                <SelectItem value="1">🥈 Silver</SelectItem>
                <SelectItem value="2">🥇 Gold</SelectItem>
                <SelectItem value="3">💎 Platinum</SelectItem>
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
                  onChange={(e) => handleMinAmountChange(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Max Order Amount</label>
                <Input
                  type="number"
                  placeholder="e.g., 10000"
                  value={maxOrderAmountInput}
                  onChange={(e) => handleMaxAmountChange(e.target.value)}
                />
              </div>

              {/* District */}
              <div className="space-y-2">
                <label className="text-sm font-medium">District</label>
                <Select
                  value={filters.district || "all"}
                  onValueChange={(value) =>
                    updateFilter("district", value === "all" ? "" : value)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Districts</SelectItem>
                    {districts.map((district) => (
                      <SelectItem key={district} value={district}>
                        {district}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                    {customerTags.map((tag) => (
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
                      onFiltersChange({ ...filtersRef.current, search: "" });
                    } else if (key === "phone") {
                      setPhoneInput("");
                      onFiltersChange({ ...filtersRef.current, phone: "" });
                    } else if (key === "minOrderAmount") {
                      setMinOrderAmountInput("");
                      onFiltersChange({
                        ...filtersRef.current,
                        minOrderAmount: "",
                      });
                    } else if (key === "maxOrderAmount") {
                      setMaxOrderAmountInput("");
                      onFiltersChange({
                        ...filtersRef.current,
                        maxOrderAmount: "",
                      });
                    } else {
                      updateFilter(
                        key,
                        key.includes("Type") ||
                          key.includes("Rate") ||
                          key === "district" ||
                          key === "level"
                          ? "all"
                          : ""
                      );
                    }
                  };

                  // Special handling for tag to show name instead of ID
                  let displayValue = typeof value === "string" ? value : "";
                  if (key === "tag") {
                    if (value === "no_tag") {
                      displayValue = "No Tag";
                    } else if (value !== "all") {
                      const selectedTag = customerTags.find(
                        (tag) => tag._id === value
                      );
                      displayValue = selectedTag
                        ? selectedTag.name
                        : (value as string);
                    }
                  } else if (key === "courierSuccessRate" && value !== "all") {
                    // Make success rate more readable
                    const rateOption = courierSuccessRateOptions.find(
                      (option) => option.value === value
                    );
                    displayValue = rateOption
                      ? rateOption.label
                      : (value as string);
                  } else if (key === "level" && value !== "all") {
                    // Make level more readable
                    const levelValue = parseInt(value as string);
                    displayValue = getCustomerLevelTitle(levelValue);
                  }

                  return (
                    <Badge
                      key={key}
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      {key.replace(/([A-Z])/g, " $1").trim()}: {displayValue}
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
