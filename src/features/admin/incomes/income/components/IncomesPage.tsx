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
import { PurposeManagement } from "./PurposeManagement";
import { EditPurposeDialog } from "./EditPurposeDialog";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import {
  deleteIncome,
  deleteIncomePurpose,
  getIncomePurposes,
  getIncomes,
  getIncomesSummary,
  Income,
  IncomePurpose,
  updateIncomePurpose,
} from "../lib/api/incomeService";
import { PageHeaderSkeleton } from "@/features/admin/expenses/expense/components/skeletons/PageHeaderSkeleton";
import { TabsSkeleton } from "@/features/admin/expenses/expense/components/skeletons/TabsSkeleton";
import { StatsCardsSkeleton } from "@/features/admin/expenses/expense/components/skeletons/StatsCardsSkeleton";
import { DataTableSkeleton } from "@/features/admin/expenses/expense/components/skeletons/DataTableSkeleton";
import { PurposeManagementSkeleton } from "@/features/admin/expenses/expense/components/skeletons/PurposeManagementSkeleton";

export default function IncomesPage() {
  const [incomePurposes, setIncomePurposes] = useState<IncomePurpose[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [filteredIncomes, setFilteredIncomes] = useState<Income[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [loading, setLoading] = useState(true);
  const [purposesLoading, setPurposesLoading] = useState(false);
  const [incomesLoading, setIncomesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("incomes");
  type TopPurpose = {
    _id: string;
    purpose: string;
    count: number;
    total_amount: number;
  };

  type SummaryData = {
    total_incomes: number;
    total_amount: number;
    current_month_incomes: number;
    current_month_amount: number;
    recent_incomes: number;
    top_purposes: TopPurpose[];
  };

  const [summaryData, setSummaryData] = useState<SummaryData>({
    total_incomes: 0,
    total_amount: 0,
    current_month_incomes: 0,
    current_month_amount: 0,
    recent_incomes: 0,
    top_purposes: [],
  });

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

  // Fetch data on component mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Filter incomes when search, purpose, or date range changes
  useEffect(() => {
    if (activeTab === "incomes") {
      fetchIncomes();
    }
  }, [searchTerm, purposeFilter, dateRange, activeTab]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchIncomePurposes(),
        fetchIncomes(),
        fetchSummary(),
      ]);
    } catch (error) {
      console.error("Error fetching initial data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchIncomePurposes = async () => {
    try {
      setPurposesLoading(true);
      const response = await getIncomePurposes({ limit: 100 });
      setIncomePurposes(response.data.income_purposes);
    } catch (error) {
      console.error("Error fetching income purposes:", error);
      toast.error("Failed to fetch income categories");
    } finally {
      setPurposesLoading(false);
    }
  };

  const fetchIncomes = async () => {
    try {
      setIncomesLoading(true);
      const params: any = {
        page: 1,
        limit: 100,
        sort: "income_date",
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

      const response = await getIncomes(params);
      setIncomes(response.data.incomes);
      setFilteredIncomes(response.data.incomes);
    } catch (error) {
      console.error("Error fetching incomes:", error);
      toast.error("Failed to fetch incomes");
    } finally {
      setIncomesLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await getIncomesSummary();
      setSummaryData(response.data);
    } catch (error) {
      console.error("Error fetching summary:", error);
      toast.error("Failed to fetch summary data");
    }
  };

  // Handle add income purpose
  const handleAddIncomePurpose = async () => {
    await fetchIncomePurposes();
    setIsAddPurposeDialogOpen(false);
    toast.success("Income category created successfully");
  };

  // Handle add income
  const handleAddIncome = async () => {
    await Promise.all([fetchIncomes(), fetchSummary()]);
    setIsAddIncomeDialogOpen(false);
    toast.success("Income created successfully");
  };

  // Handle edit income
  const handleEditIncome = async () => {
    await Promise.all([fetchIncomes(), fetchSummary()]);
    setEditIncome(null);
    toast.success("Income updated successfully");
  };

  // Handle delete income
  const handleDeleteIncome = async (incomeId: string) => {
    try {
      await deleteIncome(incomeId);
      await Promise.all([fetchIncomes(), fetchSummary()]);
      setDeleteIncomeItem(null);
      toast.success("Income deleted successfully");
    } catch (error) {
      console.error("Error deleting income:", error);
      toast.error("Failed to delete income");
    }
  };

  // Handle edit purpose
  const handleEditPurpose = async (data: { purpose: string }) => {
    if (!editPurpose) return;

    try {
      await updateIncomePurpose(editPurpose._id, data);
      await fetchIncomePurposes();
      setEditPurpose(null);
      toast.success("Income purpose updated successfully");
    } catch (error) {
      console.error("Error updating income purpose:", error);
      throw error;
    }
  };

  // Handle delete purpose
  const handleDeletePurpose = async (purposeId: string) => {
    try {
      await deleteIncomePurpose(purposeId);
      await fetchIncomePurposes();
      setDeletePurpose(null);
      toast.success("Income purpose deleted successfully");
    } catch (error) {
      console.error("Error deleting income purpose:", error);
      toast.error("Failed to delete income purpose");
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
              Income Management
            </h1>
            <p className="text-muted-foreground">
              Track and manage your business income with detailed
              categorization.
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="incomes" className="cursor-pointer">
              Incomes
            </TabsTrigger>
            <TabsTrigger value="purposes" className="cursor-pointer">
              Manage Purposes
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
              <Button
                onClick={() => setIsAddIncomeDialogOpen(true)}
                className="cursor-pointer"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Income
              </Button>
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
                    {formatCurrency(summaryData.total_amount)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {summaryData.total_incomes} income
                    {summaryData.total_incomes !== 1 ? "s" : ""}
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
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(summaryData.current_month_amount)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {summaryData.current_month_incomes} income
                    {summaryData.current_month_incomes !== 1 ? "s" : ""}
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
                    {summaryData.total_incomes > 0
                      ? formatCurrency(
                          summaryData.total_amount / summaryData.total_incomes
                        )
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
                  <div className="text-2xl font-bold">
                    {incomePurposes.length}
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
                        placeholder="Search incomes by note..."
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
                  <DatePickerWithRange
                    date={dateRange}
                    setDate={setDateRange}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <IncomeDataTable
                  data={filteredIncomes}
                  incomePurposes={incomePurposes}
                  onView={setViewIncome}
                  onEdit={setEditIncome}
                  onDelete={setDeleteIncomeItem}
                  loading={incomesLoading}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="purposes" className="space-y-6">
            {purposesLoading ? (
              <PurposeManagementSkeleton />
            ) : (
              <PurposeManagement
                type="income"
                purposes={incomePurposes}
                onAdd={() => setIsAddPurposeDialogOpen(true)}
                onEdit={setEditPurpose}
                onDelete={setDeletePurpose}
                onRefresh={fetchIncomePurposes}
              />
            )}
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
