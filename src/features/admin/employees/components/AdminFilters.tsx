"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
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
import { useDebounce } from "@/hook/useDebounce";

interface AdminFiltersProps {
  filters: {
    search: string;
    role: string;
    status: string;
  };
  onFiltersChange: (filters: any) => void;
  onReset: () => void;
  roles: Array<{ _id: string; role_name: string }>;
}

export function AdminFilters({
  filters,
  onFiltersChange,
  onReset,
  roles = [], // Default to empty array
}: AdminFiltersProps) {
  // Debug log to see what we're getting
  console.log("AdminFilters roles prop:", roles);
  console.log("AdminFilters roles type:", typeof roles);
  console.log("AdminFilters roles isArray:", Array.isArray(roles));

  // Use ref to store latest filters to avoid dependency issues
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // Local state for search input to provide immediate UI feedback
  const [searchInput, setSearchInput] = useState(filters.search);

  // Debounce the search input for consistent behavior
  const debouncedSearch = useDebounce(searchInput, 300);

  // Ensure roles is always an array with additional safety checks
  const safeRoles = useMemo(() => {
    if (!roles) return [];
    if (Array.isArray(roles)) return roles;

    // If roles is an object with a data property (common API response pattern)
    if (
      typeof roles === "object" &&
      "data" in roles &&
      Array.isArray((roles as any).data)
    ) {
      return (roles as any).data;
    }

    // If roles is an object with a roles property
    if (
      typeof roles === "object" &&
      "roles" in roles &&
      Array.isArray((roles as any).roles)
    ) {
      return (roles as any).roles;
    }

    console.warn("AdminFilters: roles prop is not an array:", roles);
    return [];
  }, [roles]);

  // Update filters when debounced values change
  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      onFiltersChange({ ...filtersRef.current, search: debouncedSearch });
    }
  }, [debouncedSearch, onFiltersChange]);

  // Sync local state when filters change from external source (like reset)
  useEffect(() => {
    if (filters.search !== searchInput) {
      setSearchInput(filters.search);
    }
  }, [filters.search]);

  const updateFilter = useCallback(
    (key: string, value: string) => {
      onFiltersChange({ ...filtersRef.current, [key]: value });
    },
    [onFiltersChange]
  );

  const activeFiltersCount = useMemo(() => {
    const filtersToCheck = {
      ...filters,
      search: searchInput, // Use local input for immediate feedback
    };

    const activeFilters = Object.entries(filtersToCheck).filter(
      ([key, value]) => {
        return value && value !== "" && value !== "all";
      }
    );
    return activeFilters.length;
  }, [filters, searchInput]);

  const statusOptions = [
    { label: "All Status", value: "all" },
    { label: "Active", value: "active" },
    { label: "Inactive", value: "inactive" },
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
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {/* Search */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Search Admin</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Admin Name or Email"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Role Filter */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <Select
              value={filters.role || "all"}
              onValueChange={(value) =>
                updateFilter("role", value === "all" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {safeRoles.map((role: any) => (
                  <SelectItem key={role._id} value={role._id}>
                    {role.role_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Status</label>
            <Select
              value={filters.status || "all"}
              onValueChange={(value) =>
                updateFilter("status", value === "all" ? "" : value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
                search: searchInput, // Show current input value
              }).map(([key, value]) => {
                if (value && value !== "" && value !== "all") {
                  const handleClearFilter = () => {
                    if (key === "search") {
                      setSearchInput("");
                      onFiltersChange({ ...filtersRef.current, search: "" });
                    } else {
                      updateFilter(key, "all");
                    }
                  };

                  // Make filter values more readable
                  let displayValue = typeof value === "string" ? value : "";
                  if (key === "status") {
                    const statusOption = statusOptions.find(
                      (option) => option.value === value
                    );
                    displayValue = statusOption
                      ? statusOption.label
                      : (value as string);
                  } else if (key === "role") {
                    const selectedRole = safeRoles.find(
                      (role: any) => role._id === value
                    );
                    displayValue = selectedRole
                      ? selectedRole.role_name
                      : (value as string);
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
