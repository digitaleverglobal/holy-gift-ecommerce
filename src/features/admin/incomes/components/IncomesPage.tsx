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
  TrendingUp,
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
import { DatePickerWithRange } from "./DatePickerWithRange";
import { IncomeDataTable } from "./IncomeDataTable";
import { AddIncomePurposeDialog } from "./AddIncomePurposeDialog";
import { AddIncomeDialog } from "./AddIncomeDialog";
import { ViewIncomeDialog } from "./ViewIncomeDialog";
import { EditIncomeDialog } from "./EditIncomeDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

// Mock data for income purposes
const mockIncomePurposes = [
  {
    _id: 1,
    purpose: "Product Sales",
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    purpose: "Service Revenue",
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    purpose: "Consulting Fees",
    created_at: "2024-01-13T14:20:00Z",
    updated_at: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    purpose: "Investment Returns",
    created_at: "2024-01-12T11:45:00Z",
    updated_at: "2024-01-12T11:45:00Z",
  },
  {
    _id: 5,
    purpose: "Rental Income",
    created_at: "2024-01-11T16:30:00Z",
    updated_at: "2024-01-11T16:30:00Z",
  },
  {
    _id: 6,
    purpose: "Commission",
    created_at: "2024-01-10T08:20:00Z",
    updated_at: "2024-01-10T08:20:00Z",
  },
  {
    _id: 7,
    purpose: "Other Income",
    created_at: "2024-01-09T13:15:00Z",
    updated_at: "2024-01-09T13:15:00Z",
  },
];

// Mock data for incomes
const mockIncomes = [
  {
    _id: 1,
    income_date: "2024-01-15T00:00:00Z",
    amount: 45000,
    purpose: 1,
    income_note: "Monthly product sales revenue from online store",
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    income_date: "2024-01-14T00:00:00Z",
    amount: 25000,
    purpose: 2,
    income_note: "Web development service for client project",
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    income_date: "2024-01-13T00:00:00Z",
    amount: 15000,
    purpose: 3,
    income_note: "Business strategy consulting for startup",
    created_at: "2024-01-13T14:20:00Z",
    updated_at: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    income_date: "2024-01-12T00:00:00Z",
    amount: 8500,
    purpose: 4,
    income_note: "Quarterly dividend from investment portfolio",
    created_at: "2024-01-12T11:45:00Z",
    updated_at: "2024-01-12T11:45:00Z",
  },
  {
    _id: 5,
    income_date: "2024-01-11T00:00:00Z",
    amount: 12000,
    purpose: 5,
    income_note: "Monthly rental income from commercial property",
    created_at: "2024-01-11T16:30:00Z",
    updated_at: "2024-01-11T16:30:00Z",
  },
  {
    _id: 6,
    income_date: "2024-01-10T00:00:00Z",
    amount: 6500,
    purpose: 6,
    income_note: "Sales commission from partner referrals",
    created_at: "2024-01-10T08:20:00Z",
    updated_at: "2024-01-10T08:20:00Z",
  },
  {
    _id: 7,
    income_date: "2024-01-09T00:00:00Z",
    amount: 3200,
    purpose: 7,
    income_note: "Freelance writing and content creation",
    created_at: "2024-01-09T13:15:00Z",
    updated_at: "2024-01-09T13:15:00Z",
  },
  {
    _id: 8,
    income_date: "2024-01-08T00:00:00Z",
    amount: 18000,
    purpose: 1,
    income_note: "Additional product sales from promotional campaign",
    created_at: "2024-01-08T10:45:00Z",
    updated_at: "2024-01-08T10:45:00Z",
  },
];

type IncomePurpose = (typeof mockIncomePurposes)[0];
type Income = (typeof mockIncomes)[0];

export default function IncomesPage() {
  const [incomePurposes, setIncomePurposes] =
    useState<IncomePurpose[]>(mockIncomePurposes);
  const [incomes, setIncomes] = useState<Income[]>(mockIncomes);
  const [filteredIncomes, setFilteredIncomes] = useState<Income[]>(mockIncomes);
  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  // Dialog states
  const [isAddIncomeDialogOpen, setIsAddIncomeDialogOpen] = useState(false);
  const [isAddPurposeDialogOpen, setIsAddPurposeDialogOpen] = useState(false);
  const [viewIncome, setViewIncome] = useState<Income | null>(null);
  const [editIncome, setEditIncome] = useState<Income | null>(null);
  const [deleteIncome, setDeleteIncome] = useState<Income | null>(null);

  // Filter incomes based on search, purpose, and date range
  useEffect(() => {
    let filtered = incomes;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter((income) =>
        income.income_note.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Purpose filter
    if (purposeFilter !== "all") {
      filtered = filtered.filter(
        (income) => income.purpose.toString() === purposeFilter
      );
    }

    // Date range filter
    if (dateRange?.from && dateRange?.to) {
      filtered = filtered.filter((income) => {
        const incomeDate = new Date(income.income_date);
        return incomeDate >= dateRange.from! && incomeDate <= dateRange.to!;
      });
    }

    setFilteredIncomes(filtered);
  }, [searchTerm, purposeFilter, dateRange, incomes]);

  // Get purpose name by ID
  const getPurposeName = (purposeId: number) => {
    const purpose = incomePurposes.find((p) => p._id === purposeId);
    return purpose?.purpose || "Unknown";
  };

  // Handle add income purpose
  const handleAddIncomePurpose = (newPurpose: any) => {
    const purpose = {
      _id: Math.max(...incomePurposes.map((p) => p._id)) + 1,
      ...newPurpose,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setIncomePurposes((prev) => [purpose, ...prev]);
    setIsAddPurposeDialogOpen(false);
    console.log("New income purpose added:", purpose);
  };

  // Handle add income
  const handleAddIncome = (newIncome: any) => {
    const income = {
      _id: Math.max(...incomes.map((i) => i._id)) + 1,
      ...newIncome,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setIncomes((prev) => [income, ...prev]);
    setIsAddIncomeDialogOpen(false);
    console.log("New income added:", income);
  };

  // Handle edit income
  const handleEditIncome = (updatedIncome: any) => {
    setIncomes((prev) =>
      prev.map((income) =>
        income._id === updatedIncome._id
          ? { ...updatedIncome, updated_at: new Date().toISOString() }
          : income
      )
    );
    setEditIncome(null);
    console.log("Income updated:", updatedIncome);
  };

  // Handle delete income
  const handleDeleteIncome = (incomeId: number) => {
    setIncomes((prev) => prev.filter((income) => income._id !== incomeId));
    setDeleteIncome(null);
    console.log("Income deleted:", incomeId);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BDT",
    }).format(amount);
  };

  const totalIncomes = filteredIncomes.reduce(
    (sum, income) => sum + income.amount,
    0
  );
  const thisMonthIncomes = incomes.filter((income) => {
    const incomeDate = new Date(income.income_date);
    const now = new Date();
    return (
      incomeDate.getMonth() === now.getMonth() &&
      incomeDate.getFullYear() === now.getFullYear()
    );
  });
  const thisMonthTotal = thisMonthIncomes.reduce(
    (sum, income) => sum + income.amount,
    0
  );

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Income Management
            </h1>
            <p className="text-muted-foreground">
              Track and manage your business income with detailed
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
              onClick={() => setIsAddIncomeDialogOpen(true)}
              className="cursor-pointer"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Income
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Income
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(totalIncomes)}
              </div>
              <p className="text-xs text-muted-foreground">
                {filteredIncomes.length} income
                {filteredIncomes.length !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(thisMonthTotal)}
              </div>
              <p className="text-xs text-muted-foreground">
                {thisMonthIncomes.length} income
                {thisMonthIncomes.length !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avg. per Income
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {filteredIncomes.length > 0
                  ? formatCurrency(totalIncomes / filteredIncomes.length)
                  : "$0.00"}
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Income Categories
              </CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{incomePurposes.length}</div>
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
                    placeholder="Search incomes by note..."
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
                    {incomePurposes.map((purpose) => (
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
            <IncomeDataTable
              data={filteredIncomes}
              incomePurposes={incomePurposes}
              onView={setViewIncome}
              onEdit={setEditIncome}
              onDelete={setDeleteIncome}
            />
          </CardContent>
        </Card>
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
        incomePurposes={incomePurposes}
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

      <DeleteConfirmDialog
        item={deleteIncome}
        itemType="income"
        open={!!deleteIncome}
        onOpenChange={(open) => !open && setDeleteIncome(null)}
        onConfirm={() => deleteIncome && handleDeleteIncome(deleteIncome._id)}
      />
    </div>
  );
}
