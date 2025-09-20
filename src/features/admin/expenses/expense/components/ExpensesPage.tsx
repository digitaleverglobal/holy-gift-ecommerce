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
  const search = searchParams.get("search") || "";
  const purposeFilter = searchParams.get("purpose") || "all";
  const startDate = searchParams.get("start_date");
  const endDate = searchParams.get("end_date");
  const minAmount = searchParams.get("min_amount") || "";
  const maxAmount = searchParams.get("max_amount") || "";

  // Validate and initialize date range
  const initialDateRange = (() => {
    if (startDate && endDate) {
      const from = new Date(startDate);
      const to = new Date(endDate);
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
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
  const activeTab = searchParams.get("tab") || "expenses";

  // Handle tab change with filter clearing
  const handleTabChange = (newTab: string) => {
    const params = new URLSearchParams(searchParams.toString());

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

  // Handle filter changes
  const handlePurposeChange = (value: string) => {
    setPurpose(value);
    updateQuery("purpose", value);
  };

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
    setDateRange(range);

    if (!range || !range.from) {
      updateQueries({ start_date: null, end_date: null });
      return;
    }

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
    } catch (error) {
      console.error("Error deleting expense purpose:", error);
      toast.error("Failed to delete expense purpose");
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
    <div className="container mx-auto">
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
              <Button
                onClick={() => setIsAddPurposeDialogOpen(true)}
                variant="outline"
                className="cursor-pointer"
              >
                <FileText className="mr-2 h-4 w-4" />
                Add Purpose
              </Button>
              <Button
                onClick={() => setIsAddExpenseDialogOpen(true)}
                className="cursor-pointer"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Expense
              </Button>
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
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex items-center space-x-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search expenses by note..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="max-w-sm cursor-pointer"
                      />
                    </div>
                    <Select value={purpose} onValueChange={handlePurposeChange}>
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
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      placeholder="Min amount"
                      value={minAmountInput}
                      onChange={(e) => handleMinAmountChange(e.target.value)}
                      className="w-[120px]"
                    />
                    <Input
                      type="number"
                      placeholder="Max amount"
                      value={maxAmountInput}
                      onChange={(e) => handleMaxAmountChange(e.target.value)}
                      className="w-[120px]"
                    />
                  </div>
                  <DatePickerWithRange
                    date={dateRange}
                    setDate={handleDateRangeChange}
                  />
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
