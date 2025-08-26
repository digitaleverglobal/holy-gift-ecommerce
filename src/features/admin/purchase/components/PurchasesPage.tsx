"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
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
import {
  mockPurchaseHistory,
  mockPurchases,
  mockPurchaseSummary,
  mockSuppliers,
  Purchase,
  PurchaseHistory,
} from "../mockdata/mockPurchases";
import { PurchaseDataTable } from "./PurchaseDataTable";
import { PurchaseHistoryDataTable } from "./paymentHistory/PurchaseHistoryDataTable";
import { AddPurchaseHistoryDialog } from "./paymentHistory/AddPurchaseHistoryDialog";
import { DatePickerWithRange } from "./DatePickerWithRange";
import { PurchaseSummaryCards } from "./PurchaseSummaryCards";

export default function PurchasesPage() {
  // Filter states
  const [searchInput, setSearchInput] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  // Dialog states
  const [isAddHistoryDialogOpen, setIsAddHistoryDialogOpen] = useState(false);
  const [viewPurchase, setViewPurchase] = useState<Purchase | null>(null);
  const [editPurchase, setEditPurchase] = useState<Purchase | null>(null);
  const [deletePurchase, setDeletePurchase] = useState<Purchase | null>(null);
  const [viewHistory, setViewHistory] = useState<PurchaseHistory | null>(null);
  const [editHistory, setEditHistory] = useState<PurchaseHistory | null>(null);
  const [deleteHistory, setDeleteHistory] = useState<PurchaseHistory | null>(
    null
  );

  // Router for navigation
  const router = useRouter();

  // Filter purchases
  const filteredPurchases = useMemo(() => {
    return mockPurchases.filter((purchase) => {
      // Search filter
      if (searchInput) {
        const searchLower = searchInput.toLowerCase();
        const matchesSearch =
          purchase.invoice_number.toLowerCase().includes(searchLower) ||
          purchase.supplier.name.toLowerCase().includes(searchLower) ||
          purchase.products.some((p) =>
            p.name.toLowerCase().includes(searchLower)
          );
        if (!matchesSearch) return false;
      }

      // Supplier filter
      if (
        supplierFilter !== "all" &&
        purchase.supplier._id !== supplierFilter
      ) {
        return false;
      }

      // Payment status filter
      if (
        paymentStatusFilter !== "all" &&
        purchase.payment_status !== paymentStatusFilter
      ) {
        return false;
      }

      // Status filter
      if (statusFilter !== "all" && purchase.status !== statusFilter) {
        return false;
      }

      // Date range filter
      if (dateRange?.from || dateRange?.to) {
        const purchaseDate = new Date(purchase.purchase_date);
        if (dateRange.from && purchaseDate < dateRange.from) return false;
        if (dateRange.to && purchaseDate > dateRange.to) return false;
      }

      return true;
    });
  }, [
    searchInput,
    supplierFilter,
    paymentStatusFilter,
    statusFilter,
    dateRange,
  ]);

  // Filter purchase history
  const filteredHistory = useMemo(() => {
    return mockPurchaseHistory.filter((history) => {
      // Search filter
      if (searchInput) {
        const searchLower = searchInput.toLowerCase();
        const matchesSearch =
          history.purchase_invoice.toLowerCase().includes(searchLower) ||
          history.supplier_name.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Date range filter
      if (dateRange?.from || dateRange?.to) {
        const paymentDate = new Date(history.payment_date);
        if (dateRange.from && paymentDate < dateRange.from) return false;
        if (dateRange.to && paymentDate > dateRange.to) return false;
      }

      return true;
    });
  }, [searchInput, dateRange]);

  // Action handlers
  const handleAddHistory = (data: any) => {
    console.log("Adding payment history:", data);
    setIsAddHistoryDialogOpen(false);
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
    // In a real app, you would make an API call here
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
    toast.success("Payment history deleted successfully");
  };

  return (
    <div className="container mx-auto ">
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
        <div className="flex gap-2 justify-end"></div>
        {/* Summary Cards */}
        <PurchaseSummaryCards summary={mockPurchaseSummary} />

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
                      setDate={setDateRange}
                      className="w-auto"
                    />
                    <Select
                      value={supplierFilter}
                      onValueChange={setSupplierFilter}
                    >
                      <SelectTrigger className="w-[200px] cursor-pointer">
                        <SelectValue placeholder="Filter by supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="cursor-pointer">
                          All Suppliers
                        </SelectItem>
                        {mockSuppliers.map((supplier) => (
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
                    <Select
                      value={paymentStatusFilter}
                      onValueChange={setPaymentStatusFilter}
                    >
                      <SelectTrigger className="w-[200px] cursor-pointer">
                        <SelectValue placeholder="Payment status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="cursor-pointer">
                          All Status
                        </SelectItem>
                        <SelectItem value="paid" className="cursor-pointer">
                          Paid
                        </SelectItem>
                        <SelectItem value="partial" className="cursor-pointer">
                          Partial
                        </SelectItem>
                        <SelectItem value="due" className="cursor-pointer">
                          Due
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                    >
                      <SelectTrigger className="w-[200px] cursor-pointer">
                        <SelectValue placeholder="Order status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="cursor-pointer">
                          All Status
                        </SelectItem>
                        <SelectItem
                          value="completed"
                          className="cursor-pointer"
                        >
                          Completed
                        </SelectItem>
                        <SelectItem value="pending" className="cursor-pointer">
                          Pending
                        </SelectItem>
                        <SelectItem
                          value="cancelled"
                          className="cursor-pointer"
                        >
                          Cancelled
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <PurchaseDataTable
                  data={filteredPurchases}
                  onView={handleViewPurchase}
                  onEdit={handleEditPurchase}
                  onDelete={handleDeletePurchase}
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
                      setDate={setDateRange}
                      className="w-auto"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <PurchaseHistoryDataTable
                  data={filteredHistory}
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
