"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type { DateRange } from "react-day-picker";
import { DatePickerWithRange } from "./DatePickerWithRange";
import { PurchaseDataTable } from "./PurchaseDataTable";
import { PurchaseHistoryDataTable } from "./paymentHistory/PurchaseHistoryDataTable";
import { AddPurchaseHistoryDialog } from "./paymentHistory/AddPurchaseHistoryDialog";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
import { Purchase, PurchasesPartialResponse } from "../types/purchase.types";
import { SuppliersPartialResponse } from "../../suppliers/types/supplier.types";
import { PurchaseHistory } from "../types/purchaseHistory.type";

interface PurchasesPageProps {
  purchasesData: PurchasesPartialResponse;
  suppliersData: SuppliersPartialResponse;
  // purchaseSummaryResponse: Promise<PurchaseSummaryResponse>;
}

export default function PurchasesPage({
  purchasesData,
  suppliersData,
}: // purchaseSummaryResponse,
PurchasesPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams.get("search") || "";
  const supplierFilter = searchParams.get("supplier_id") || "all";
  const startDate = searchParams.get("start_date");
  const endDate = searchParams.get("end_date");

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

  // State management
  const [searchInput, setSearchInput] = useState(search);
  const [supplier, setSupplier] = useState(supplierFilter);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialDateRange
  );
  const [isAddHistoryDialogOpen, setIsAddHistoryDialogOpen] = useState(false);
  const [viewPurchase, setViewPurchase] = useState<Purchase | null>(null);
  const [editPurchase, setEditPurchase] = useState<Purchase | null>(null);
  const [deletePurchase, setDeletePurchase] = useState<Purchase | null>(null);
  const [viewHistory, setViewHistory] = useState<PurchaseHistory | null>(null);
  const [editHistory, setEditHistory] = useState<PurchaseHistory | null>(null);
  const [deleteHistory, setDeleteHistory] = useState<PurchaseHistory | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const debouncedSearch = useDebounce(searchInput, 300);
  const purchases = purchasesData.purchases;
  const pagination = purchasesData.pagination;
  const suppliers = suppliersData.suppliers;

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page"); // Reset to page 1 on filter change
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
  const handleSupplierChange = (value: string) => {
    setSupplier(value);
    updateQuery("supplier_id", value);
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

    params.delete("page"); // Reset pagination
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

  // Action handlers
  const handleAddHistory = (data: any) => {
    console.log("Adding payment history:", data);
    setIsAddHistoryDialogOpen(false);
    router.refresh();
    toast.success("Payment history added successfully");
  };

  const handleViewPurchase = (purchase: Purchase) => {
    console.log("[v0] Viewing purchase:", purchase);
    router.push(`/purchases/${purchase._id}/view`);
  };

  const handleEditPurchase = (purchase: Purchase) => {
    console.log("[v0] Editing purchase:", purchase);
    router.push(`/purchases/${purchase._id}/edit`);
  };

  const handleDeletePurchase = (purchase: Purchase) => {
    console.log("[v0] Deleting purchase:", purchase);
    router.refresh();
    toast.success("Purchase deleted successfully");
  };

  const handleViewHistory = (history: PurchaseHistory) => {
    console.log("[v0] Viewing history:", history);
    setViewHistory(history);
  };

  const handleEditHistory = (history: PurchaseHistory) => {
    console.log("[v0] Editing history:", history);
    setEditHistory(history);
  };

  const handleDeleteHistory = (history: PurchaseHistory) => {
    console.log("[v0] Deleting history:", history);
    setDeleteHistory(history);
    router.refresh();
    toast.success("Payment history deleted successfully");
  };

  return (
    <div className="container mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Purchase Management
            </h1>
            <p className="text-muted-foreground">
              Manage your purchase orders and payment history effectively.
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        {/* <Suspense fallback={<StatsCardsSkeleton />}>
          <PurchaseSummaryCards summaryResponse={purchaseSummaryResponse} />
        </Suspense> */}

        {/* Main Content */}
        <Tabs defaultValue="purchases" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="purchases" className="cursor-pointer">
              Purchase List
            </TabsTrigger>
            <TabsTrigger value="history" className="cursor-pointer">
              Payment History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="purchases" className="space-y-6">
            {/* Filters */}
            <div className="flex gap-2 justify-end">
              <Button
                onClick={() => {
                  router.push("/admin/inventory/purchase/create");
                }}
                className="cursor-pointer"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Purchase
              </Button>
            </div>

            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex items-center space-x-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search purchases..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="max-w-sm cursor-pointer"
                      />
                    </div>
                    <DatePickerWithRange
                      date={dateRange}
                      setDate={handleDateRangeChange}
                      className="w-auto"
                    />
                    <Select
                      value={supplier}
                      onValueChange={handleSupplierChange}
                    >
                      <SelectTrigger className="w-[200px] cursor-pointer">
                        <SelectValue placeholder="Filter by supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="cursor-pointer">
                          All Suppliers
                        </SelectItem>
                        {suppliers.map((supplier) => (
                          <SelectItem
                            key={supplier._id}
                            value={supplier._id}
                            className="cursor-pointer"
                          >
                            {supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <PurchaseDataTable
                  data={purchases}
                  onView={handleViewPurchase}
                  onEdit={handleEditPurchase}
                  onDelete={handleDeletePurchase}
                  loading={isPending}
                />
                <Pagination
                  pagination={pagination}
                  currentPage={pagination.page}
                  updateQuery={updateQuery}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            {/* Action Buttons */}
            <div className="flex gap-2 justify-end">
              <Button
                onClick={() => setIsAddHistoryDialogOpen(true)}
                className="cursor-pointer bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Payment History
              </Button>
            </div>

            {/* Filters */}
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex items-center space-x-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search payment history..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="max-w-sm cursor-pointer"
                      />
                    </div>
                    <DatePickerWithRange
                      date={dateRange}
                      setDate={handleDateRangeChange}
                      className="w-auto"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <PurchaseHistoryDataTable
                  data={[]} // Note: Payment history is not fetched in this example
                  onView={handleViewHistory}
                  onEdit={handleEditHistory}
                  onDelete={handleDeleteHistory}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddPurchaseHistoryDialog
        open={isAddHistoryDialogOpen}
        onOpenChange={setIsAddHistoryDialogOpen}
        onSubmit={handleAddHistory}
      />
    </div>
  );
}
