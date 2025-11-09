"use client";

import React, { useState, useCallback, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Filter, X, Plus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";
import { useDebounce } from "@/hook/useDebounce";
import {
  CashInHand,
  CashInHandPartialResponse,
  CashInHandSummaryResponse,
} from "../types/cash-in-hand.types";
import { CashInHandDataTable } from "./CashInHandDataTable";
import { AddCashInHandDialog } from "./AddCashInHandDialog";
import CashInHandSummaryCard from "./CashInHandSummaryCard";
import { deleteCashInHand } from "../lib/api/cashInHandService";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

interface CashInHandPageProps {
  cashInHandData: CashInHandPartialResponse;
  cashInHandSummaryResponse: Promise<CashInHandSummaryResponse>;
}

export function CashInHandPage({
  cashInHandData,
  cashInHandSummaryResponse,
}: CashInHandPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams.get("search") || "";
  const startDate = searchParams.get("start_date");
  const endDate = searchParams.get("end_date");
  const minAmount = searchParams.get("min_amount") || "";
  const maxAmount = searchParams.get("max_amount") || "";

  // Validate and initialize date range
  const initialDateRange = (() => {
    if (startDate && endDate) {
      try {
        const from = new Date(startDate);
        const to = new Date(endDate);
        if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
          return { from, to };
        }
      } catch (error) {
        console.error("Invalid date range in URL:", error);
      }
    }
    return undefined;
  })();

  // Dialog states
  const [isAddCashInHandDialogOpen, setIsAddCashInHandDialogOpen] =
    useState(false);
  const [viewCashInHand, setViewCashInHand] = useState<CashInHand | null>(null);
  const [editCashInHand, setEditCashInHand] = useState<CashInHand | null>(null);
  const [deleteCashInHandItem, setDeleteCashInHandItem] =
    useState<CashInHand | null>(null);
  const [searchInput, setSearchInput] = useState(search);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );
  const [minAmountInput, setMinAmountInput] = useState(minAmount);
  const [maxAmountInput, setMaxAmountInput] = useState(maxAmount);

  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();

  const pagination = cashInHandData.pagination;

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    // Reset page to 1 when searching or filtering (but not when changing page itself)
    if (key !== "page") {
      params.delete("page");
    }

    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Sync debounced search with query params
  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch]);

  const updateQueries = (
    entries: Record<string, string | null | undefined>
  ) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(entries).forEach(([key, value]) => {
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    // Reset page to 1 when filtering
    params.delete("page");
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    if (!range || !range.from) {
      setDateRange(undefined);
      updateQueries({ start_date: null, end_date: null });
      return;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today

    // Validate that dates are not in the future
    const fromDate = new Date(range.from);
    if (fromDate > today) {
      toast.error("Start date cannot be in the future");
      return;
    }

    if (range.to) {
      const toDate = new Date(range.to);
      if (toDate > today) {
        toast.error("End date cannot be in the future");
        return;
      }
    }

    setDateRange(range);
    updateQueries({
      start_date: range.from ? format(range.from, "yyyy-MM-dd") : null,
      end_date: range.to ? format(range.to, "yyyy-MM-dd") : null,
    });
  };

  const handleMinAmountChange = (value: string) => {
    setMinAmountInput(value);
    updateQuery("min_amount", value);
  };

  const handleMaxAmountChange = (value: string) => {
    setMaxAmountInput(value);
    updateQuery("max_amount", value);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setDateRange(undefined);
    setMinAmountInput("");
    setMaxAmountInput("");

    // Clear all filter params
    const params = new URLSearchParams();
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Action handlers
  const handleAddCashInHand = () => {
    setIsAddCashInHandDialogOpen(true);
  };

  const handleViewCashInHand = (cashInHand: CashInHand) => {
    setViewCashInHand(cashInHand);
  };

  const handleEditCashInHand = (cashInHand: CashInHand) => {
    setEditCashInHand(cashInHand);
  };

  const handleDeleteCashInHand = async (cashInHandId: string) => {
    try {
      await deleteCashInHand(cashInHandId);
      toast.success("Cash in hand deleted successfully");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete cash in hand");
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <CashInHandSummaryCard
        cashInHandSummaryResponse={cashInHandSummaryResponse}
      />

      {/* Main Content */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Cash In Hand Records</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Manage your cash in hand records and track balance
              </p>
            </div>
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.OTHER_INCOMES.VIEW}
            >
              <Button
                onClick={handleAddCashInHand}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Cash In Hand
              </Button>
            </StrictUserPermissionsWrapper>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Filters</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Search */}
              <div className="space-y-2">
                <Label htmlFor="search">Search</Label>
                <Input
                  id="search"
                  placeholder="Search by note..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>

              {/* Date Range */}
              <div className="space-y-2">
                <Label>Date Range</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !dateRange && "text-muted-foreground"
                      )}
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
                      disabled={(date) => date > new Date()}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Min Amount */}
              <div className="space-y-2">
                <Label htmlFor="min_amount">Min Amount</Label>
                <Input
                  id="min_amount"
                  type="number"
                  placeholder="0"
                  value={minAmountInput}
                  onChange={(e) => handleMinAmountChange(e.target.value)}
                />
              </div>

              {/* Max Amount */}
              <div className="space-y-2">
                <Label htmlFor="max_amount">Max Amount</Label>
                <Input
                  id="max_amount"
                  type="number"
                  placeholder="1000000"
                  value={maxAmountInput}
                  onChange={(e) => handleMaxAmountChange(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Data Table */}
          <CashInHandDataTable
            data={cashInHandData?.cash_in_hand || []}
            onView={handleViewCashInHand}
            onEdit={handleEditCashInHand}
            onDelete={(cashInHand) => setDeleteCashInHandItem(cashInHand)}
            loading={isPending}
          />
        </CardContent>
      </Card>

      {/* Add Cash In Hand Dialog */}
      <AddCashInHandDialog
        open={isAddCashInHandDialogOpen}
        onOpenChange={setIsAddCashInHandDialogOpen}
        onSubmit={() => {
          setIsAddCashInHandDialogOpen(false);
          router.refresh();
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteCashInHandItem}
        onOpenChange={() => setDeleteCashInHandItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Cash In Hand Record</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this cash in hand record? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteCashInHandItem(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteCashInHandItem) {
                  handleDeleteCashInHand(deleteCashInHandItem.id);
                  setDeleteCashInHandItem(null);
                }
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
