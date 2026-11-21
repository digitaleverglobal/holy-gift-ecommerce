"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  CalendarIcon,
  Check,
  Filter,
  RotateCcw,
  ChevronsUpDown,
} from "lucide-react";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";

interface Employee {
  _id: string;
  name: string;
  email?: string;
}

interface EmployeePerformanceFiltersProps {
  employees: Array<{ _id: string; name: string }>;
}

const ALL_EMPLOYEES_VALUE = "all";

export function EmployeePerformanceFilters({
  employees: initialEmployees,
}: EmployeePerformanceFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Fetch all employees client-side
  const [allEmployees, setAllEmployees] = useState<Employee[]>(initialEmployees);
  const [employeeComboOpen, setEmployeeComboOpen] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [performanceComboOpen, setPerformanceComboOpen] = useState(false);

  useEffect(() => {
    const fetchAllEmployees = async () => {
      try {
        const res = await fetch("/api/admin/admins?all=true");
        const response = await res.json();
        if (response.success && response.data?.users) {
          setAllEmployees(response.data.users);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };
    fetchAllEmployees();
  }, []);

  // Get initial values from URL params
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate && endDate) {
      return {
        from: new Date(startDate),
        to: new Date(endDate),
      };
    }
    return undefined;
  });

  const [selectedEmployee, setSelectedEmployee] = useState(
    searchParams.get("employeeId") || ALL_EMPLOYEES_VALUE
  );

  const [performanceRange, setPerformanceRange] = useState(
    searchParams.get("performanceRange") || "all"
  );

  // Order status filter (multi-select, stored as ?orderStatus=a,b)
  const { statuses: orderStatuses, resolve: resolveStatus } =
    useOrderStatuses();
  const [statusComboOpen, setStatusComboOpen] = useState(false);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(() =>
    (searchParams.get("orderStatus") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );

  // Update URL with new search params (supports multiple keys at once)
  const updateQuery = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === null || value === undefined || value === "all") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      // Reset to page 1 when changing filters
      params.delete("page");

      const newUrl = params.toString()
        ? `/admin/reports/employee-performance?${params.toString()}`
        : "/admin/reports/employee-performance";

      router.push(newUrl, { scroll: false });
    },
    [searchParams, router]
  );

  // Handle date range change
  const handleDateRangeChange = useCallback(
    (range: DateRange | undefined) => {
      setDateRange(range);
      if (range?.from && range?.to) {
        updateQuery({
          startDate: format(range.from, "yyyy-MM-dd"),
          endDate: format(range.to, "yyyy-MM-dd")
        });
      } else {
        updateQuery({ startDate: null, endDate: null });
      }
    },
    [updateQuery]
  );

  // Handle employee change
  const handleEmployeeChange = useCallback(
    (value: string) => {
      setSelectedEmployee(value);
      updateQuery({ employeeId: value === ALL_EMPLOYEES_VALUE ? null : value });
    },
    [updateQuery]
  );

  // Handle performance range change
  const handlePerformanceRangeChange = useCallback(
    (value: string) => {
      setPerformanceRange(value);
      updateQuery({ performanceRange: value === "all" ? null : value });
    },
    [updateQuery]
  );

  // Toggle an order status; an empty selection means "all statuses"
  const handleStatusToggle = useCallback(
    (slug: string) => {
      const next =
        slug === "all"
          ? []
          : selectedStatuses.includes(slug)
            ? selectedStatuses.filter((s) => s !== slug)
            : [...selectedStatuses, slug];
      setSelectedStatuses(next);
      updateQuery({ orderStatus: next.length ? next.join(",") : null });
    },
    [selectedStatuses, updateQuery]
  );

  // Reset all filters
  const handleReset = useCallback(() => {
    setDateRange(undefined);
    setSelectedEmployee(ALL_EMPLOYEES_VALUE);
    setPerformanceRange("all");
    setSelectedStatuses([]);
    router.push("/admin/reports/employee-performance", { scroll: false });
  }, [router]);

  // Count active filters
  const activeFiltersCount =
    (dateRange?.from ? 1 : 0) +
    (selectedEmployee !== ALL_EMPLOYEES_VALUE ? 1 : 0) +
    (performanceRange !== "all" ? 1 : 0) +
    (selectedStatuses.length > 0 ? 1 : 0);

  const selectedStatusLabel =
    selectedStatuses.length === 0
      ? "All Statuses"
      : selectedStatuses.length === 1
        ? resolveStatus(selectedStatuses[0]).label
        : `${selectedStatuses.length} statuses selected`;

  // Filter employees based on search
  const filteredEmployeesForCombo = allEmployees.filter((emp) => {
    if (!employeeSearch.trim()) return true;
    const q = employeeSearch.toLowerCase();
    return (
      emp.name?.toLowerCase().includes(q) ||
      emp.email?.toLowerCase().includes(q)
    );
  });

  const selectedEmployeeLabel =
    selectedEmployee === ALL_EMPLOYEES_VALUE
      ? "All Employees"
      : allEmployees.find((e) => e._id === selectedEmployee)?.name ?? "Select employee";

  return (
    <Card className="mb-4 gap-0 bg-gradient-to-br from-white via-amber-50 to-amber-100 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold">Filters</h3>
            </div>
            {activeFiltersCount > 0 && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                {activeFiltersCount} active
              </span>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Date Range Filter */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Date Range</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} -{" "}
                        {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={handleDateRangeChange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Employee Filter - Searchable Dropdown */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Employee</Label>
            <Popover open={employeeComboOpen} onOpenChange={setEmployeeComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={employeeComboOpen}
                  className="w-full justify-between font-normal"
                >
                  <span className="truncate">{selectedEmployeeLabel}</span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] p-0"
                align="start"
              >
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Search employee..."
                    value={employeeSearch}
                    onValueChange={setEmployeeSearch}
                  />
                  <CommandList>
                    <CommandEmpty>No employee found.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value={ALL_EMPLOYEES_VALUE}
                        onSelect={() => {
                          handleEmployeeChange(ALL_EMPLOYEES_VALUE);
                          setEmployeeComboOpen(false);
                          setEmployeeSearch("");
                        }}
                      >
                        All Employees
                      </CommandItem>
                      {filteredEmployeesForCombo.map((emp) => (
                        <CommandItem
                          key={emp._id}
                          value={emp._id}
                          onSelect={() => {
                            handleEmployeeChange(emp._id);
                            setEmployeeComboOpen(false);
                            setEmployeeSearch("");
                          }}
                        >
                          <div className="flex flex-col">
                            <span>{emp.name}</span>
                            {emp.email && (
                              <span className="text-xs text-muted-foreground">
                                {emp.email}
                              </span>
                            )}
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Performance Range Filter */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Performance Range</Label>
            <Popover open={performanceComboOpen} onOpenChange={setPerformanceComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start font-normal"
                >
                  {performanceRange === "all"
                    ? "All Performance"
                    : `${performanceRange}%`}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command>
                  <CommandList>
                    <CommandGroup>
                      <CommandItem
                        value="all"
                        onSelect={() => {
                          handlePerformanceRangeChange("all");
                          setPerformanceComboOpen(false);
                        }}
                      >
                        All Performance
                      </CommandItem>
                      <CommandItem
                        value="0-30"
                        onSelect={() => {
                          handlePerformanceRangeChange("0-30");
                          setPerformanceComboOpen(false);
                        }}
                      >
                        0% - 30%
                      </CommandItem>
                      <CommandItem
                        value="31-50"
                        onSelect={() => {
                          handlePerformanceRangeChange("31-50");
                          setPerformanceComboOpen(false);
                        }}
                      >
                        31% - 50%
                      </CommandItem>
                      <CommandItem
                        value="51-70"
                        onSelect={() => {
                          handlePerformanceRangeChange("51-70");
                          setPerformanceComboOpen(false);
                        }}
                      >
                        51% - 70%
                      </CommandItem>
                      <CommandItem
                        value="71-90"
                        onSelect={() => {
                          handlePerformanceRangeChange("71-90");
                          setPerformanceComboOpen(false);
                        }}
                      >
                        71% - 90%
                      </CommandItem>
                      <CommandItem
                        value="91-100"
                        onSelect={() => {
                          handlePerformanceRangeChange("91-100");
                          setPerformanceComboOpen(false);
                        }}
                      >
                        91% - 100%
                      </CommandItem>
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Order Status Filter - multi-select */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Order Status</Label>
            <Popover open={statusComboOpen} onOpenChange={setStatusComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={statusComboOpen}
                  className="w-full justify-between font-normal"
                >
                  <span className="truncate">{selectedStatusLabel}</span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] p-0"
                align="start"
              >
                <Command>
                  <CommandInput placeholder="Search status..." />
                  <CommandList>
                    <CommandEmpty>No status found.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="all"
                        onSelect={() => handleStatusToggle("all")}
                      >
                        <Check
                          className={`mr-2 h-4 w-4 ${
                            selectedStatuses.length === 0
                              ? "opacity-100"
                              : "opacity-0"
                          }`}
                        />
                        All Statuses
                      </CommandItem>
                      {orderStatuses.map((status) => (
                        <CommandItem
                          key={status.slug}
                          value={`${status.label} ${status.slug}`}
                          onSelect={() => handleStatusToggle(status.slug)}
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${
                              selectedStatuses.includes(status.slug)
                                ? "opacity-100"
                                : "opacity-0"
                            }`}
                          />
                          {status.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Active Filters Display */}
        {activeFiltersCount > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex flex-wrap gap-2">
              {dateRange?.from && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Date Range:</span>
                  <span>
                    {format(dateRange.from, "MMM dd")} -{" "}
                    {dateRange.to ? format(dateRange.to, "MMM dd") : "..."}
                  </span>
                </div>
              )}
              {selectedEmployee !== ALL_EMPLOYEES_VALUE && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Employee:</span>
                  <span>
                    {allEmployees.find((emp) => emp._id === selectedEmployee)
                      ?.name || "Selected Employee"}
                  </span>
                </div>
              )}
              {performanceRange !== "all" && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Performance:</span>
                  <span>{performanceRange}%</span>
                </div>
              )}
              {selectedStatuses.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md text-sm">
                  <span className="font-medium">Order Status:</span>
                  <span>
                    {selectedStatuses
                      .map((slug) => resolveStatus(slug).label)
                      .join(", ")}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}