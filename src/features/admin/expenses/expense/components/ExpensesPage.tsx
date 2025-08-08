"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  DollarSign,
  Calendar,
  TrendingDown,
  FileText,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DateRange } from "react-day-picker";
import { ExpenseDataTable } from "./ExpenseDataTable";
import { AddExpensePurposeDialog } from "./AddExpensePurposeDialog";
import { AddExpenseDialog } from "./AddExpenseDialog";
import { ViewExpenseDialog } from "./ViewExpenseDialog";
import { EditExpenseDialog } from "./EditExpenseDialog";
import { DatePickerWithRange } from "./DatePickerWithRange";

import { toast } from "sonner";
import {
  getExpenses,
  getExpensesSummary,
  getExpensePurposes,
  deleteExpense,
  updateExpensePurpose,
  deleteExpensePurpose,
  type Expense,
  type ExpensePurpose,
} from "../../lib/api/expenseService";
import { PageHeaderSkeleton } from "./skeletons/PageHeaderSkeleton";
import { TabsSkeleton } from "./skeletons/TabsSkeleton";
import { StatsCardsSkeleton } from "./skeletons/StatsCardsSkeleton";
import { DataTableSkeleton } from "./skeletons/DataTableSkeleton";
import { PurposeManagementSkeleton } from "./skeletons/PurposeManagementSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { PurposeManagement } from "@/features/admin/incomes/income/components/PurposeManagement";
import { EditPurposeDialog } from "@/features/admin/incomes/income/components/EditPurposeDialog";
import { DeleteConfirmDialog } from "@/features/admin/incomes/income/components/DeleteConfirmDialog";

export default function ExpensesPage() {
  const [expensePurposes, setExpensePurposes] = useState<ExpensePurpose[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [loading, setLoading] = useState(true);
  const [purposesLoading, setPurposesLoading] = useState(false);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("expenses");
  type TopPurpose = {
    _id: string;
    purpose: string;
    count: number;
    total_amount: number;
  };

  type SummaryData = {
    total_expenses: number;
    total_amount: number;
    current_month_expenses: number;
    current_month_amount: number;
    recent_expenses: number;
    top_purposes: TopPurpose[];
  };

  const [summaryData, setSummaryData] = useState<SummaryData>({
    total_expenses: 0,
    total_amount: 0,
    current_month_expenses: 0,
    current_month_amount: 0,
    recent_expenses: 0,
    top_purposes: [],
  });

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

  // Fetch data on component mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Filter expenses when search, purpose, or date range changes
  useEffect(() => {
    if (activeTab === "expenses") {
      fetchExpenses();
    }
  }, [searchTerm, purposeFilter, dateRange, activeTab]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchExpensePurposes(),
        fetchExpenses(),
        fetchSummary(),
      ]);
    } catch (error) {
      console.error("Error fetching initial data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchExpensePurposes = async () => {
    try {
      setPurposesLoading(true);
      const response = await getExpensePurposes({ limit: 100 });
      setExpensePurposes(response.data.expense_purposes);
    } catch (error) {
      console.error("Error fetching expense purposes:", error);
      toast.error("Failed to fetch expense categories");
    } finally {
      setPurposesLoading(false);
    }
  };

  const fetchExpenses = async () => {
    try {
      setExpensesLoading(true);
      const params: any = {
        page: 1,
        limit: 100,
        sort: "expense_date",
        order: "desc" as const,
      };

      if (searchTerm) {
        params.search = searchTerm;
      }

      if (purposeFilter !== "all") {
        params.purpose = purposeFilter;
      }

      if (dateRange?.from && dateRange?.to) {
        params.start_date = dateRange.from.toISOString().split("T")[0];
        params.end_date = dateRange.to.toISOString().split("T")[0];
      }

      const response = await getExpenses(params);
      setExpenses(response.data.expenses);
      setFilteredExpenses(response.data.expenses);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      toast.error("Failed to fetch expenses");
    } finally {
      setExpensesLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await getExpensesSummary();
      setSummaryData(response.data);
    } catch (error) {
      console.error("Error fetching summary:", error);
      toast.error("Failed to fetch summary data");
    }
  };

  // Handle add expense purpose
  const handleAddExpensePurpose = async () => {
    await fetchExpensePurposes();
    setIsAddPurposeDialogOpen(false);
    toast.success("Expense category created successfully");
  };

  // Handle add expense
  const handleAddExpense = async () => {
    await Promise.all([fetchExpenses(), fetchSummary()]);
    setIsAddExpenseDialogOpen(false);
    toast.success("Expense created successfully");
  };

  // Handle edit expense
  const handleEditExpense = async () => {
    await Promise.all([fetchExpenses(), fetchSummary()]);
    setEditExpense(null);
    toast.success("Expense updated successfully");
  };

  // Handle delete expense
  const handleDeleteExpense = async (expenseId: string) => {
    try {
      await deleteExpense(expenseId);
      await Promise.all([fetchExpenses(), fetchSummary()]);
      setDeleteExpenseItem(null);
      toast.success("Expense deleted successfully");
    } catch (error) {
      console.error("Error deleting expense:", error);
      toast.error("Failed to delete expense");
    }
  };

  // Handle edit purpose
  const handleEditPurpose = async (data: { purpose: string }) => {
    if (!editPurpose) return;

    try {
      await updateExpensePurpose(editPurpose._id, data);
      await fetchExpensePurposes();
      setEditPurpose(null);
      toast.success("Expense purpose updated successfully");
    } catch (error) {
      console.error("Error updating expense purpose:", error);
      throw error;
    }
  };

  // Handle delete purpose
  const handleDeletePurpose = async (purposeId: string) => {
    try {
      await deleteExpensePurpose(purposeId);
      await fetchExpensePurposes();
      setDeletePurpose(null);
      toast.success("Expense purpose deleted successfully");
    } catch (error) {
      console.error("Error deleting expense purpose:", error);
      toast.error("Failed to delete expense purpose");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BDT",
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="container mx-auto">
        <div className="space-y-6">
          <PageHeaderSkeleton />
          <TabsSkeleton />
          <div className="flex gap-2 justify-end">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-28" />
          </div>
          <StatsCardsSkeleton />
          <DataTableSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Expense Management
            </h1>
            <p className="text-muted-foreground">
              Track and manage your business expenses with detailed
              categorization.
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="expenses" className="cursor-pointer">
              Expenses
            </TabsTrigger>
            <TabsTrigger value="purposes" className="cursor-pointer">
              Manage Purposes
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
            <div className="grid gap-4 md:grid-cols-4">
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Expenses
                  </CardTitle>
                  <TrendingDown className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(summaryData.total_amount)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {summaryData.total_expenses} expense
                    {summaryData.total_expenses !== 1 ? "s" : ""}
                  </p>
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    This Month
                  </CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(summaryData.current_month_amount)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {summaryData.current_month_expenses} expense
                    {summaryData.current_month_expenses !== 1 ? "s" : ""}
                  </p>
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Avg. per Expense
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {summaryData.total_expenses > 0
                      ? formatCurrency(
                          summaryData.total_amount / summaryData.total_expenses
                        )
                      : "$0.00"}
                  </div>
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Expense Categories
                  </CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {expensePurposes.length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Active purposes
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex items-center space-x-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search expenses by note..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="max-w-sm cursor-pointer"
                      />
                    </div>
                    <Select
                      value={purposeFilter}
                      onValueChange={setPurposeFilter}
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
                  <DatePickerWithRange
                    date={dateRange}
                    setDate={setDateRange}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <ExpenseDataTable
                  data={filteredExpenses}
                  expensePurposes={expensePurposes}
                  onView={setViewExpense}
                  onEdit={setEditExpense}
                  onDelete={setDeleteExpenseItem}
                  loading={expensesLoading}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="purposes" className="space-y-6">
            {purposesLoading ? (
              <PurposeManagementSkeleton />
            ) : (
              <PurposeManagement
                type="expense"
                purposes={expensePurposes}
                onAdd={() => setIsAddPurposeDialogOpen(true)}
                onEdit={setEditPurpose}
                onDelete={setDeletePurpose}
                onRefresh={fetchExpensePurposes}
              />
            )}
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
