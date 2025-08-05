"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { DatePickerWithRange } from "@/features/admin/incomes/income/components/DatePickerWithRange";
import { DeleteConfirmDialog } from "@/features/admin/attributes/components/DeleteConfirmDialog";

// Mock data for expense purposes
const mockExpensePurposes = [
  {
    _id: 1,
    purpose: "Courier Charge",
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    purpose: "Employee Food Cost",
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    purpose: "Employee Salary",
    created_at: "2024-01-13T14:20:00Z",
    updated_at: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    purpose: "Other Cost",
    created_at: "2024-01-12T11:45:00Z",
    updated_at: "2024-01-12T11:45:00Z",
  },
  {
    _id: 5,
    purpose: "Transport Cost",
    created_at: "2024-01-11T16:30:00Z",
    updated_at: "2024-01-11T16:30:00Z",
  },
  {
    _id: 6,
    purpose: "Office Rent",
    created_at: "2024-01-10T08:20:00Z",
    updated_at: "2024-01-10T08:20:00Z",
  },
  {
    _id: 7,
    purpose: "Utilities",
    created_at: "2024-01-09T13:15:00Z",
    updated_at: "2024-01-09T13:15:00Z",
  },
];

// Mock data for expenses
const mockExpenses = [
  {
    _id: 1,
    expense_date: "2024-01-15T00:00:00Z",
    amount: 2500,
    purpose: 1,
    expense_note: "Monthly courier service charges for deliveries",
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    expense_date: "2024-01-14T00:00:00Z",
    amount: 15000,
    expense_note: "Team lunch and office snacks for the week",
    purpose: 2,
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    expense_date: "2024-01-13T00:00:00Z",
    amount: 85000,
    purpose: 3,
    expense_note: "Monthly salary payment for development team",
    created_at: "2024-01-13T14:20:00Z",
    updated_at: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    expense_date: "2024-01-12T00:00:00Z",
    amount: 5000,
    purpose: 5,
    expense_note: "Taxi fare for client meeting and office supplies pickup",
    created_at: "2024-01-12T11:45:00Z",
    updated_at: "2024-01-12T11:45:00Z",
  },
  {
    _id: 5,
    expense_date: "2024-01-11T00:00:00Z",
    amount: 3500,
    purpose: 4,
    expense_note: "Office cleaning service and maintenance",
    created_at: "2024-01-11T16:30:00Z",
    updated_at: "2024-01-11T16:30:00Z",
  },
  {
    _id: 6,
    expense_date: "2024-01-10T00:00:00Z",
    amount: 25000,
    purpose: 6,
    expense_note: "Monthly office rent payment",
    created_at: "2024-01-10T08:20:00Z",
    updated_at: "2024-01-10T08:20:00Z",
  },
  {
    _id: 7,
    expense_date: "2024-01-09T00:00:00Z",
    amount: 4500,
    purpose: 7,
    expense_note: "Electricity and internet bills",
    created_at: "2024-01-09T13:15:00Z",
    updated_at: "2024-01-09T13:15:00Z",
  },
  {
    _id: 8,
    expense_date: "2024-01-08T00:00:00Z",
    amount: 1200,
    purpose: 1,
    expense_note: "Express delivery for urgent documents",
    created_at: "2024-01-08T10:45:00Z",
    updated_at: "2024-01-08T10:45:00Z",
  },
];

type ExpensePurpose = (typeof mockExpensePurposes)[0];
type Expense = (typeof mockExpenses)[0];

export default function ExpensesPage() {
  const [expensePurposes, setExpensePurposes] =
    useState<ExpensePurpose[]>(mockExpensePurposes);
  const [expenses, setExpenses] = useState<Expense[]>(mockExpenses);
  const [filteredExpenses, setFilteredExpenses] =
    useState<Expense[]>(mockExpenses);
  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  // Dialog states
  const [isAddExpenseDialogOpen, setIsAddExpenseDialogOpen] = useState(false);
  const [isAddPurposeDialogOpen, setIsAddPurposeDialogOpen] = useState(false);
  const [viewExpense, setViewExpense] = useState<Expense | null>(null);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [deleteExpense, setDeleteExpense] = useState<Expense | null>(null);

  // Filter expenses based on search, purpose, and date range
  useEffect(() => {
    let filtered = expenses;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter((expense) =>
        expense.expense_note.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Purpose filter
    if (purposeFilter !== "all") {
      filtered = filtered.filter(
        (expense) => expense.purpose.toString() === purposeFilter
      );
    }

    // Date range filter
    if (dateRange?.from && dateRange?.to) {
      filtered = filtered.filter((expense) => {
        const expenseDate = new Date(expense.expense_date);
        return expenseDate >= dateRange.from! && expenseDate <= dateRange.to!;
      });
    }

    setFilteredExpenses(filtered);
  }, [searchTerm, purposeFilter, dateRange, expenses]);

  // Get purpose name by ID
  const getPurposeName = (purposeId: number) => {
    const purpose = expensePurposes.find((p) => p._id === purposeId);
    return purpose?.purpose || "Unknown";
  };

  // Handle add expense purpose
  const handleAddExpensePurpose = (newPurpose: any) => {
    const purpose = {
      _id: Math.max(...expensePurposes.map((p) => p._id)) + 1,
      ...newPurpose,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setExpensePurposes((prev) => [purpose, ...prev]);
    setIsAddPurposeDialogOpen(false);
    console.log("New expense purpose added:", purpose);
  };

  // Handle add expense
  const handleAddExpense = (newExpense: any) => {
    const expense = {
      _id: Math.max(...expenses.map((e) => e._id)) + 1,
      ...newExpense,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setExpenses((prev) => [expense, ...prev]);
    setIsAddExpenseDialogOpen(false);
    console.log("New expense added:", expense);
  };

  // Handle edit expense
  const handleEditExpense = (updatedExpense: any) => {
    setExpenses((prev) =>
      prev.map((expense) =>
        expense._id === updatedExpense._id
          ? { ...updatedExpense, updated_at: new Date().toISOString() }
          : expense
      )
    );
    setEditExpense(null);
    console.log("Expense updated:", updatedExpense);
  };

  // Handle delete expense
  const handleDeleteExpense = (expenseId: number) => {
    setExpenses((prev) => prev.filter((expense) => expense._id !== expenseId));
    setDeleteExpense(null);
    console.log("Expense deleted:", expenseId);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BDT",
    }).format(amount);
  };

  const totalExpenses = filteredExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );
  const thisMonthExpenses = expenses.filter((expense) => {
    const expenseDate = new Date(expense.expense_date);
    const now = new Date();
    return (
      expenseDate.getMonth() === now.getMonth() &&
      expenseDate.getFullYear() === now.getFullYear()
    );
  });
  const thisMonthTotal = thisMonthExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );

  return (
    <div className="container mx-auto py-8 px-4">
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
          <div className="flex gap-2">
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
                {formatCurrency(totalExpenses)}
              </div>
              <p className="text-xs text-muted-foreground">
                {filteredExpenses.length} expense
                {filteredExpenses.length !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatCurrency(thisMonthTotal)}
              </div>
              <p className="text-xs text-muted-foreground">
                {thisMonthExpenses.length} expense
                {thisMonthExpenses.length !== 1 ? "s" : ""}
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
                {filteredExpenses.length > 0
                  ? formatCurrency(totalExpenses / filteredExpenses.length)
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
              <div className="text-2xl font-bold">{expensePurposes.length}</div>
              <p className="text-xs text-muted-foreground">Active purposes</p>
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
                <Select value={purposeFilter} onValueChange={setPurposeFilter}>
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
                        value={purpose._id.toString()}
                        className="cursor-pointer"
                      >
                        {purpose.purpose}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DatePickerWithRange date={dateRange} setDate={setDateRange} />
            </div>
          </CardHeader>
          <CardContent>
            <ExpenseDataTable
              data={filteredExpenses}
              expensePurposes={expensePurposes}
              onView={setViewExpense}
              onEdit={setEditExpense}
              onDelete={setDeleteExpense}
            />
          </CardContent>
        </Card>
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

      <DeleteConfirmDialog
        item={deleteExpense}
        itemType="expense"
        open={!!deleteExpense}
        onOpenChange={(open) => !open && setDeleteExpense(null)}
        onConfirm={() =>
          deleteExpense && handleDeleteExpense(deleteExpense._id)
        }
      />
    </div>
  );
}
