"use client";

import { useState, useEffect, Suspense, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  FileText,
  SquareChartGantt,
  BanknoteArrowUp,
  X,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DateRange } from "react-day-picker";
import { DatePickerWithRange } from "./DatePickerWithRange";
import { IncomeDataTable } from "./IncomeDataTable";
import { AddIncomePurposeDialog } from "./AddIncomePurposeDialog";
import { AddIncomeDialog } from "./AddIncomeDialog";
import { ViewIncomeDialog } from "./ViewIncomeDialog";
import { EditIncomeDialog } from "./EditIncomeDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { PurposeManagement } from "./PurposeManagement";
import { EditPurposeDialog } from "./EditPurposeDialog";
import { toast } from "sonner";
import {
  deleteIncome,
  deleteIncomePurpose,
  Income,
  IncomePurpose,
  updateIncomePurpose,
} from "../lib/api/incomeService";
import { StatsCardsSkeleton } from "@/features/admin/expenses/expense/components/skeletons/StatsCardsSkeleton";
import {
  IncomesPartialResponse,
  IncomeSummaryResponse,
} from "../types/income.types";
import IncomesSummaryCard from "./IncomesSummaryCard";
import { IncomePurposesPartialResponse } from "../types/incomePurpose.types";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
interface IncomesTabProps {
  incomesData: IncomesPartialResponse;
  incomePurposesData: IncomePurposesPartialResponse;
  incomesSummaryResponse: Promise<IncomeSummaryResponse>;
}

export function IncomesPage({
  incomesData,
  incomePurposesData,
  incomesSummaryResponse,
}: IncomesTabProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams?.get("search") || "";
  const purposeFilter = searchParams?.get("purpose") || "all";
  const startDate = searchParams?.get("start_date");
  const endDate = searchParams?.get("end_date");
  const minAmount = searchParams?.get("min_amount") || "";
  const maxAmount = searchParams?.get("max_amount") || "";
  // Validate and initialize date range
  const initialDateRange = (() => {
    if (startDate && endDate) {
      const from = new Date(startDate);
      const to = new Date(endDate);
      const today = new Date();
      today.setHours(23, 59, 59, 999); // End of today

      // Ensure dates are valid and not in the future
      if (
        !isNaN(from.getTime()) &&
        !isNaN(to.getTime()) &&
        from <= today &&
        to <= today
      ) {
        return { from, to };
      }
    }
    return undefined;
  })();

  // Dialog states
  const [isAddIncomeDialogOpen, setIsAddIncomeDialogOpen] = useState(false);
  const [isAddPurposeDialogOpen, setIsAddPurposeDialogOpen] = useState(false);
  const [viewIncome, setViewIncome] = useState<Income | null>(null);
  const [editIncome, setEditIncome] = useState<Income | null>(null);
  const [deleteIncomeItem, setDeleteIncomeItem] = useState<Income | null>(null);
  const [editPurpose, setEditPurpose] = useState<IncomePurpose | null>(null);
  const [deletePurpose, setDeletePurpose] = useState<IncomePurpose | null>(
    null
  );
  const [searchInput, setSearchInput] = useState(search);
  const [purpose, setPurpose] = useState(purposeFilter);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );
  const [minAmountInput, setMinAmountInput] = useState(minAmount);
  const [maxAmountInput, setMaxAmountInput] = useState(maxAmount);
  // Get active tab from URL or default to "incomes"
  const activeTab = searchParams?.get("tab") || "incomes";

  // Handle tab change with filter clearing
  const handleTabChange = (newTab: string) => {
    const params = new URLSearchParams(searchParams?.toString() || "");

    // Set the new tab
    params.set("tab", newTab);

    // Clear all filters and pagination when switching tabs
    params.delete("search");
    params.delete("purpose");
    params.delete("start_date");
    params.delete("end_date");
    params.delete("min_amount");
    params.delete("max_amount");
    params.delete("page");

    router.push(`?${params.toString()}`, { scroll: false });
  };

  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();
  // const incomes = incomesData.incomes;
  const pagination = incomesData.pagination;
  const incomePurposes = incomePurposesData.income_purposes;
  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams?.toString() || "");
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

  // Handle filter changes
  const handlePurposeChange = (value: string) => {
    setPurpose(value);
    updateQuery("purpose", value);
  };

  const updateQueries = (
    entries: Record<string, string | null | undefined>
  ) => {
    const params = new URLSearchParams(searchParams?.toString() || "");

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
      setDateRange(range);
      updateQueries({ start_date: null, end_date: null });
      return;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today

    // Validate that dates are not in the future
    const fromDate = new Date(range.from);
    const toDate = range.to ? new Date(range.to) : new Date(range.from);

    if (fromDate > today || toDate > today) {
      toast.error("Cannot select future dates for income filtering");
      return;
    }

    setDateRange(range);

    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);

    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);

    updateQueries({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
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
    // Reset all filter states
    setSearchInput("");
    setPurpose("all");
    setDateRange(undefined);
    setMinAmountInput("");
    setMaxAmountInput("");

    // Clear all query parameters except tab and page
    const params = new URLSearchParams(searchParams?.toString() || "");
    const currentTab = params.get("tab");

    // Clear all filter-related params
    params.delete("search");
    params.delete("purpose");
    params.delete("start_date");
    params.delete("end_date");
    params.delete("min_amount");
    params.delete("max_amount");
    params.delete("page"); // Reset to first page

    // Keep the current tab
    if (currentTab) {
      params.set("tab", currentTab);
    }

    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Action handlers
  const handleAddIncomePurpose = () => {
    router.refresh();
    setIsAddPurposeDialogOpen(false);
    toast.success("Income purpose created successfully");
  };

  const handleAddIncome = () => {
    router.refresh();
    setIsAddIncomeDialogOpen(false);
    toast.success("Income created successfully");
  };

  const handleEditIncome = () => {
    router.refresh();
    setEditIncome(null);
    toast.success("Income updated successfully");
  };

  const handleDeleteIncome = async (incomeId: string) => {
    try {
      await deleteIncome(incomeId);
      router.refresh();
      setDeleteIncomeItem(null);
      toast.success("Income deleted successfully");
    } catch (error) {
      console.error("Error deleting income:", error);
      toast.error("Failed to delete income");
    }
  };

  const handleEditPurpose = async (data: { purpose?: string }) => {
    if (!editPurpose || !data.purpose) return;
    try {
      await updateIncomePurpose(editPurpose._id, { purpose: data.purpose });
      router.refresh();
      setEditPurpose(null);
      toast.success("Income purpose updated successfully");
    } catch (error) {
      console.error("Error updating income purpose:", error);
      toast.error("Failed to update income purpose");
    }
  };

  const handleDeletePurpose = async (purposeId: string) => {
    try {
      await deleteIncomePurpose(purposeId);
      router.refresh();
      setDeletePurpose(null);
      toast.success("Income purpose deleted successfully");
    } catch (error: any) {
      console.error("Error deleting income purpose:", error);
      let errorMessage = "Failed to delete income purpose";

      try {
        // Try to parse the JSON error response
        const errorText = error?.message || "";
        const parsedError = JSON.parse(errorText);
        errorMessage = parsedError?.error?.message || errorMessage;
      } catch {
        // If parsing fails, try direct access
        errorMessage = error?.error?.message || error?.message || errorMessage;
      }

      toast.error(errorMessage);
    }
  };

  const fetchIncomePurposes = async () => {
    try {
      router.refresh();
    } catch (error) {
      console.error("Error fetching income purposes:", error);
    }
  };

  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Income Management
            </h1>
            <p className="text-muted-foreground">
              Track and manage your business income with detailed
              categorization.
            </p>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="w-full"
        >
          <TabsList className="grid w-fit grid-cols-2">
            <TabsTrigger value="incomes" className="cursor-pointer">
              <BanknoteArrowUp /> Incomes
            </TabsTrigger>
            <TabsTrigger value="purposes" className="cursor-pointer">
              <SquareChartGantt /> Manage Purposes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="incomes" className="space-y-6">
            {/* Action Buttons */}
            <div className="flex gap-2 justify-end">
              <Button
                onClick={() => setIsAddPurposeDialogOpen(true)}
                variant="outline"
                className="cursor-pointer"
              >
                <FileText className="mr-2 h-4 w-4" />
                Add Purpose
              </Button>
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.OTHER_INCOMES.VIEW}
              >
                <Button
                  onClick={() => setIsAddIncomeDialogOpen(true)}
                  className="cursor-pointer"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Income
                </Button>
              </StrictUserPermissionsWrapper>
            </div>

            {/* Stats Cards */}
            <Suspense fallback={<StatsCardsSkeleton />}>
              <IncomesSummaryCard
                incomesSummaryResponse={incomesSummaryResponse}
                totalIncomePurposes={incomePurposes.length}
              />
            </Suspense>

            {/* Filters */}
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left side - Search and Filters */}
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:flex-wrap">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center space-x-2">
                        <Search className="h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search incomes by note..."
                          value={searchInput}
                          onChange={(e) => setSearchInput(e.target.value)}
                          className="max-w-sm cursor-pointer"
                        />
                      </div>
                      <Select
                        value={purpose}
                        onValueChange={handlePurposeChange}
                      >
                        <SelectTrigger className="w-[200px] cursor-pointer">
                          <SelectValue placeholder="Filter by purpose" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all" className="cursor-pointer">
                            All Purposes
                          </SelectItem>
                          {incomePurposes.map((purpose) => (
                            <SelectItem
                              key={purpose._id}
                              value={purpose._id}
                              className="cursor-pointer"
                            >
                              {purpose.purpose}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center space-x-2">
                        <Input
                          type="number"
                          placeholder="Min amount"
                          value={minAmountInput}
                          onChange={(e) =>
                            handleMinAmountChange(e.target.value)
                          }
                          className="w-[120px]"
                        />
                        <Input
                          type="number"
                          placeholder="Max amount"
                          value={maxAmountInput}
                          onChange={(e) =>
                            handleMaxAmountChange(e.target.value)
                          }
                          className="w-[120px]"
                        />
                      </div>
                      <DatePickerWithRange
                        date={dateRange}
                        setDate={handleDateRangeChange}
                      />
                    </div>
                  </div>

                  {/* Right side - Clear Filters Button */}
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      onClick={handleClearFilters}
                      className="cursor-pointer border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                      title="Clear all filters"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <IncomeDataTable
                  data={incomesData.incomes}
                  incomePurposes={incomePurposes}
                  onView={setViewIncome}
                  onEdit={setEditIncome}
                  onDelete={setDeleteIncomeItem}
                  // loading={incomesLoading}
                />
                <Pagination
                  pagination={pagination}
                  currentPage={pagination.page}
                  updateQuery={updateQuery}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="purposes" className="space-y-6">
            <PurposeManagement
              type="income"
              purposes={incomePurposesData}
              onAdd={() => setIsAddPurposeDialogOpen(true)}
              onEdit={setEditPurpose}
              onDelete={setDeletePurpose}
              onRefresh={fetchIncomePurposes}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddIncomePurposeDialog
        open={isAddPurposeDialogOpen}
        onOpenChange={setIsAddPurposeDialogOpen}
        onSubmit={handleAddIncomePurpose}
      />
      <AddIncomeDialog
        open={isAddIncomeDialogOpen}
        onOpenChange={setIsAddIncomeDialogOpen}
        onSubmit={handleAddIncome}
        // incomePurposes={incomePurposes}
        incomePurposes={incomePurposesData.income_purposes}
      />
      <ViewIncomeDialog
        income={viewIncome}
        incomePurposes={incomePurposes}
        open={!!viewIncome}
        onOpenChange={(open) => !open && setViewIncome(null)}
      />
      <EditIncomeDialog
        income={editIncome}
        incomePurposes={incomePurposes}
        open={!!editIncome}
        onOpenChange={(open) => !open && setEditIncome(null)}
        onSubmit={handleEditIncome}
      />
      <EditPurposeDialog
        purpose={editPurpose}
        type="income"
        open={!!editPurpose}
        onOpenChange={(open) => !open && setEditPurpose(null)}
        onSubmit={handleEditPurpose}
      />
      <DeleteConfirmDialog
        item={deleteIncomeItem}
        itemType="income"
        open={!!deleteIncomeItem}
        onOpenChange={(open) => !open && setDeleteIncomeItem(null)}
        onConfirm={() =>
          deleteIncomeItem && handleDeleteIncome(deleteIncomeItem._id)
        }
      />
      <DeleteConfirmDialog
        item={deletePurpose}
        itemType="income purpose"
        open={!!deletePurpose}
        onOpenChange={(open) => !open && setDeletePurpose(null)}
        onConfirm={() =>
          deletePurpose && handleDeletePurpose(deletePurpose._id)
        }
      />
    </div>
  );
}
