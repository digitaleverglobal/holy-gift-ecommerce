// ExpensesPage.tsx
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
  BanknoteArrowDown,
  SquareChartGantt,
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
import { ExpenseDataTable } from "./ExpenseDataTable";
import { AddExpensePurposeDialog } from "./AddExpensePurposeDialog";
import { AddExpenseDialog } from "./AddExpenseDialog";
import { ViewExpenseDialog } from "./ViewExpenseDialog";
import { EditExpenseDialog } from "./EditExpenseDialog";

import { toast } from "sonner";
import {
  deleteExpense,
  deleteExpensePurpose,
  updateExpensePurpose,
} from "../../lib/api/expenseService";
import { StatsCardsSkeleton } from "./skeletons/StatsCardsSkeleton";

// Assume this is an adapted version of IncomesSummaryCard
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
import {
  Expense,
  ExpensePurpose,
  ExpensePurposesPartialResponse,
  ExpensesPartialResponse,
  ExpenseSummaryResponse,
} from "../types/expense.types";
import ExpensesSummaryCard from "./ExpensesSummaryCard";
import { PurposeManagement } from "@/features/admin/incomes/income/components/PurposeManagement";
import { EditPurposeDialog } from "@/features/admin/incomes/income/components/EditPurposeDialog";
import { DeleteConfirmDialog } from "@/features/admin/incomes/income/components/DeleteConfirmDialog";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

interface ExpensesTabProps {
  expensesData: ExpensesPartialResponse;
  expensePurposesData: ExpensePurposesPartialResponse;
  expenseSummaryResponse: Promise<ExpenseSummaryResponse>;
}

export function ExpensesPage({
  expensesData,
  expensePurposesData,
  expenseSummaryResponse,
}: ExpensesTabProps) {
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
  const [isAddExpenseDialogOpen, setIsAddExpenseDialogOpen] = useState(false);
  const [isAddPurposeDialogOpen, setIsAddPurposeDialogOpen] = useState(false);
  const [viewExpense, setViewExpense] = useState<Expense | null>(null);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [deleteExpenseItem, setDeleteExpenseItem] = useState<Expense | null>(
    null
  );
  const [editPurpose, setEditPurpose] = useState<ExpensePurpose | null>(null);
  const [deletePurpose, setDeletePurpose] = useState<ExpensePurpose | null>(
    null
  );
  const [searchInput, setSearchInput] = useState(search);
  const [purpose, setPurpose] = useState(purposeFilter);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );
  const [minAmountInput, setMinAmountInput] = useState(minAmount);
  const [maxAmountInput, setMaxAmountInput] = useState(maxAmount);
  // Get active tab from URL or default to "expenses"
  const activeTab = searchParams?.get("tab") || "expenses";

  // Handle tab change with filter clearing
  const handleTabChange = (newTab: string) => {
    const params = new URLSearchParams(searchParams?.toString());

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

  const pagination = expensesData.pagination;
  const expensePurposes = expensePurposesData.expense_purposes;

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams?.toString());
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
    const params = new URLSearchParams(searchParams?.toString());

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
      toast.error("Cannot select future dates for expense filtering");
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
    const params = new URLSearchParams(searchParams?.toString());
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
  const handleAddExpensePurpose = () => {
    router.refresh();
    setIsAddPurposeDialogOpen(false);
    toast.success("Expense purpose created successfully");
  };

  const handleAddExpense = () => {
    router.refresh();
    setIsAddExpenseDialogOpen(false);
    toast.success("Expense created successfully");
  };

  const handleEditExpense = () => {
    router.refresh();
    setEditExpense(null);
    toast.success("Expense updated successfully");
  };

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      await deleteExpense(expenseId);
      router.refresh();
      setDeleteExpenseItem(null);
      toast.success("Expense deleted successfully");
    } catch (error) {
      console.error("Error deleting expense:", error);
      toast.error("Failed to delete expense");
    }
  };

  const handleEditPurpose = async (data: { purpose?: string }) => {
    if (!editPurpose || !data.purpose) return;
    try {
      await updateExpensePurpose(editPurpose._id, { purpose: data.purpose });
      router.refresh();
      setEditPurpose(null);
      toast.success("Expense purpose updated successfully");
    } catch (error) {
      console.error("Error updating expense purpose:", error);
      toast.error("Failed to update expense purpose");
    }
  };

  const handleDeletePurpose = async (purposeId: string) => {
    try {
      await deleteExpensePurpose(purposeId);
      router.refresh();
      setDeletePurpose(null);
      toast.success("Expense purpose deleted successfully");
    } catch (error: any) {
      console.error("Error deleting expense purpose:", error);
      let errorMessage = "Failed to delete expense purpose";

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

  const fetchExpensePurposes = async () => {
    try {
      router.refresh();
    } catch (error) {
      console.error("Error fetching expense purposes:", error);
    }
  };

  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Expense Management
            </h1>
            <p className="text-muted-foreground">
              Track and manage your business expenses with detailed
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
            <TabsTrigger value="expenses" className="cursor-pointer">
              <BanknoteArrowDown /> Expenses
            </TabsTrigger>
            <TabsTrigger value="purposes" className="cursor-pointer">
              <SquareChartGantt /> Manage Purposes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="expenses" className="space-y-6">
            {/* Action Buttons */}
            <div className="flex gap-2 justify-end">
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.OTHER_EXPENSE.VIEW}
              >
                <Button
                  onClick={() => setIsAddPurposeDialogOpen(true)}
                  variant="outline"
                  className="cursor-pointer"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Add Purpose
                </Button>{" "}
              </StrictUserPermissionsWrapper>
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.OTHER_EXPENSE.VIEW}
              >
                <Button
                  onClick={() => setIsAddExpenseDialogOpen(true)}
                  className="cursor-pointer"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Expense
                </Button>
              </StrictUserPermissionsWrapper>
            </div>

            {/* Stats Cards */}
            <Suspense fallback={<StatsCardsSkeleton />}>
              <ExpensesSummaryCard
                expenseSummaryResponse={expenseSummaryResponse}
                totalExpensePurposes={expensePurposes.length}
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
                          placeholder="Search expenses by note..."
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
                          {expensePurposes.map((purpose) => (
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
                <ExpenseDataTable
                  data={expensesData.expenses}
                  expensePurposes={expensePurposes}
                  onView={setViewExpense}
                  onEdit={setEditExpense}
                  onDelete={setDeleteExpenseItem}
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
              type="expense"
              purposes={expensePurposesData}
              onAdd={() => setIsAddPurposeDialogOpen(true)}
              onEdit={setEditPurpose}
              onDelete={setDeletePurpose}
              onRefresh={fetchExpensePurposes}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddExpensePurposeDialog
        open={isAddPurposeDialogOpen}
        onOpenChange={setIsAddPurposeDialogOpen}
        onSubmit={handleAddExpensePurpose}
      />
      <AddExpenseDialog
        open={isAddExpenseDialogOpen}
        onOpenChange={setIsAddExpenseDialogOpen}
        onSubmit={handleAddExpense}
        expensePurposes={expensePurposes}
      />
      <ViewExpenseDialog
        expense={viewExpense}
        expensePurposes={expensePurposes}
        open={!!viewExpense}
        onOpenChange={(open) => !open && setViewExpense(null)}
      />
      <EditExpenseDialog
        expense={editExpense}
        expensePurposes={expensePurposes}
        open={!!editExpense}
        onOpenChange={(open) => !open && setEditExpense(null)}
        onSubmit={handleEditExpense}
      />
      <EditPurposeDialog
        purpose={editPurpose}
        type="expense"
        open={!!editPurpose}
        onOpenChange={(open) => !open && setEditPurpose(null)}
        onSubmit={handleEditPurpose}
      />
      <DeleteConfirmDialog
        item={deleteExpenseItem}
        itemType="expense"
        open={!!deleteExpenseItem}
        onOpenChange={(open) => !open && setDeleteExpenseItem(null)}
        onConfirm={() =>
          deleteExpenseItem && handleDeleteExpense(deleteExpenseItem._id)
        }
      />
      <DeleteConfirmDialog
        item={deletePurpose}
        itemType="expense purpose"
        open={!!deletePurpose}
        onOpenChange={(open) => !open && setDeletePurpose(null)}
        onConfirm={() =>
          deletePurpose && handleDeletePurpose(deletePurpose._id)
        }
      />
    </div>
  );
}
