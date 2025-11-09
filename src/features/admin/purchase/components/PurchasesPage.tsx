"use client";
import { useState, useEffect, useTransition, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Landmark, Plus, Search, ShoppingBag } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import type { DateRange } from "react-day-picker";
import { PurchaseDataTable } from "./PurchaseDataTable";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
import { Purchase, PurchasesPartialResponse } from "../types/purchase.types";
import { SuppliersPartialResponse } from "../../suppliers/types/supplier.types";
import {
  PaymentHistory,
  PaymentHistoryResponse,
} from "../../paymentHistory/types/paymentHistoryTypes";
import { deletePurchase } from "../lib/api/purchase.api";
import { AddPaymentHistoryDialog } from "./paymentHistory/AddPaymentHistoryDialog";
import { ViewPaymentHistoryDialog } from "./paymentHistory/ViewPaymentHistoryDialog";
import { EditPaymentHistoryDialog } from "./paymentHistory/EditPaymentHistoryDialog";
import {
  createPaymentHistory,
  updatePaymentHistory,
  deletePaymentHistory,
} from "../../paymentHistory/lib/api/paymentHistory.api";
import { DatePickerWithRange } from "./DatePickerWithRange";
import { PurchaseHistoryDataTable } from "./paymentHistory/PaymentHistoryDataTable";
import { IUserSession } from "@/hook/useHasPermission";
import { PERMISSIONS } from "../../permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

interface PurchasesPageProps {
  purchasesData: PurchasesPartialResponse;
  suppliersData: SuppliersPartialResponse;
  paymentHistoryResponse: Promise<PaymentHistoryResponse>;
  user: IUserSession;
}

export default function PurchasesPage({
  purchasesData,
  suppliersData,
  paymentHistoryResponse,
  user,
}: PurchasesPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentHistoryData = use(paymentHistoryResponse);

  // Initialize filter states from query params
  const purchaseSearch = searchParams.get("purchase_search") || "";
  const historySearch = searchParams.get("history_search") || "";
  const supplierFilter = searchParams.get("supplier_id") || "all";
  const purchaseStartDate = searchParams.get("purchase_start_date");
  const purchaseEndDate = searchParams.get("purchase_end_date");
  const historyStartDate = searchParams.get("history_start_date");
  const historyEndDate = searchParams.get("history_end_date");

  // Validate and initialize date ranges
  const purchaseInitialDateRange = (() => {
    if (purchaseStartDate && purchaseEndDate) {
      const from = new Date(purchaseStartDate);
      const to = new Date(purchaseEndDate);
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }
    return undefined;
  })();

  const historyInitialDateRange = (() => {
    if (historyStartDate && historyEndDate) {
      const from = new Date(historyStartDate);
      const to = new Date(historyEndDate);
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }
    return undefined;
  })();

  // State management
  const [purchaseSearchInput, setPurchaseSearchInput] =
    useState(purchaseSearch);
  const [historySearchInput, setHistorySearchInput] = useState(historySearch);
  const [supplier, setSupplier] = useState(supplierFilter);
  const [purchaseDateRange, setPurchaseDateRange] = useState<
    DateRange | undefined
  >(purchaseInitialDateRange);
  const [historyDateRange, setHistoryDateRange] = useState<
    DateRange | undefined
  >(historyInitialDateRange);
  const [isAddHistoryDialogOpen, setIsAddHistoryDialogOpen] = useState(false);
  const [isViewHistoryDialogOpen, setIsViewHistoryDialogOpen] = useState(false);
  const [isEditHistoryDialogOpen, setIsEditHistoryDialogOpen] = useState(false);
  const [isDeleteHistoryDialogOpen, setIsDeleteHistoryDialogOpen] =
    useState(false);
  const [viewHistory, setViewHistory] = useState<PaymentHistory | null>(null);
  const [editHistory, setEditHistory] = useState<PaymentHistory | null>(null);
  const [historyToDelete, setHistoryToDelete] = useState<PaymentHistory | null>(
    null
  );
  const [isPending, startTransition] = useTransition();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [purchaseToDelete, setPurchaseToDelete] = useState<Purchase | null>(
    null
  );

  const purchaseDebouncedSearch = useDebounce(purchaseSearchInput, 300);
  const historyDebouncedSearch = useDebounce(historySearchInput, 300);
  const purchases = purchasesData.purchases;
  const purchasesPagination = purchasesData.pagination;
  const historyPagination = paymentHistoryData.data.pagination;
  const suppliers = suppliersData.suppliers;

  // Derive current page from URL
  const purchaseCurrentPage = Number(searchParams.get("purchase_page") || 1);
  const historyCurrentPage = Number(searchParams.get("history_page") || 1);

  // Update query params with prefix
  const updateQuery = (
    prefix: string | "",
    key: string,
    value: string | null | undefined
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    const prefixedKey = prefix ? `${prefix}_${key}` : key;
    if (!value || value === "all") {
      params.delete(prefixedKey);
    } else {
      params.set(prefixedKey, value);
    }
    // Only reset page when non-page parameters change
    if (key !== "page") {
      params.delete(prefix ? `${prefix}_page` : "page");
    }
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  const updateQueries = (
    prefix: string,
    entries: Record<string, string | null | undefined>
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(entries).forEach(([key, value]) => {
      const prefixedKey = `${prefix}_${key}`;
      if (!value || value === "all") {
        params.delete(prefixedKey);
      } else {
        params.set(prefixedKey, value);
      }
    });
    // Reset page when date range changes
    params.delete(`${prefix}_page`);
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Sync debounced searches
  useEffect(() => {
    if (purchaseDebouncedSearch !== purchaseSearch) {
      updateQuery("purchase", "search", purchaseDebouncedSearch);
    }
  }, [purchaseDebouncedSearch]);

  useEffect(() => {
    if (historyDebouncedSearch !== historySearch) {
      updateQuery("history", "search", historyDebouncedSearch);
    }
  }, [historyDebouncedSearch]);

  // Handle filter changes
  const handleSupplierChange = (value: string) => {
    setSupplier(value);
    updateQuery("", "supplier_id", value);
  };

  const handlePurchaseDateRangeChange = (range: DateRange | undefined) => {
    setPurchaseDateRange(range);
    if (!range || !range.from) {
      updateQueries("purchase", { start_date: null, end_date: null });
      return;
    }
    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);
    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);
    updateQueries("purchase", {
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });
  };

  const handleHistoryDateRangeChange = (range: DateRange | undefined) => {
    setHistoryDateRange(range);
    if (!range || !range.from) {
      updateQueries("history", { start_date: null, end_date: null });
      return;
    }
    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);
    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);
    updateQueries("history", {
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });
  };

  // Action handlers
  const handleAddHistory = async (data: any) => {
    await createPaymentHistory(data);
    setIsAddHistoryDialogOpen(false);
    router.refresh();
    toast.success("Payment history added successfully");
  };

  const handleViewPurchase = (purchase: Purchase) => {
    router.push(`/admin/inventory/purchase/${purchase._id}/view`);
  };

  const handleEditPurchase = (purchase: Purchase) => {
    router.push(`/admin/inventory/purchase/${purchase._id}/edit`);
  };

  const handleDeletePurchase = (purchase: Purchase) => {
    setPurchaseToDelete(purchase);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeletePurchase = async () => {
    if (purchaseToDelete) {
      await deletePurchase(purchaseToDelete._id);
      setIsDeleteDialogOpen(false);
      setPurchaseToDelete(null);
      router.refresh();
      toast.success("Purchase deleted successfully");
    }
  };

  const handleViewHistory = (history: PaymentHistory) => {
    setViewHistory(history);
    setIsViewHistoryDialogOpen(true);
  };

  const handleEditHistory = (history: PaymentHistory) => {
    setEditHistory(history);
    setIsEditHistoryDialogOpen(true);
  };

  const handleUpdateHistory = async (data: any, id: string) => {
    await updatePaymentHistory(id, data);
    setIsEditHistoryDialogOpen(false);
    setEditHistory(null);
    router.refresh();
    toast.success("Payment history updated successfully");
  };

  const handleDeleteHistory = (history: PaymentHistory) => {
    setHistoryToDelete(history);
    setIsDeleteHistoryDialogOpen(true);
  };

  const confirmDeleteHistory = async () => {
    if (historyToDelete) {
      await deletePaymentHistory(historyToDelete._id);
      setIsDeleteHistoryDialogOpen(false);
      setHistoryToDelete(null);
      router.refresh();
      toast.success("Payment history deleted successfully");
    }
  };

  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight ">
              Purchase Management
            </h1>
            <p className="text-muted-foreground">
              Manage your purchase orders and payment history effectively.
            </p>
          </div>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="purchases" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
            <TabsTrigger
              value="purchases"
              className="flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              Purchase List
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="flex items-center gap-2 cursor-pointer"
            >
              <Landmark className="h-4 w-4" />
              Payment History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="purchases" className="space-y-6">
            {/* Filters */}
            <div className="flex gap-2 justify-end">
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.PURCHASE.CREATE_VIEW}
              >
                <Button
                  onClick={() => {
                    router.push("/admin/inventory/purchase/create");
                  }}
                  className="cursor-pointer"
                >
                  <Plus className=" h-4 w-4" />
                  Create Purchase
                </Button>
              </StrictUserPermissionsWrapper>
            </div>

            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex items-center space-x-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by invoice & note"
                        value={purchaseSearchInput}
                        onChange={(e) => setPurchaseSearchInput(e.target.value)}
                        className="max-w-sm cursor-pointer"
                      />
                    </div>
                    <DatePickerWithRange
                      date={purchaseDateRange}
                      setDate={handlePurchaseDateRangeChange}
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
                  user={user}
                />
                <Pagination
                  pagination={purchasesPagination}
                  currentPage={purchaseCurrentPage}
                  updateQuery={(key, value) =>
                    updateQuery("purchase", key, value)
                  }
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            {/* Action Buttons */}
            <div className="flex gap-2 justify-end">
              <Button
                onClick={() => setIsAddHistoryDialogOpen(true)}
                className="cursor-pointer "
              >
                <Plus className=" h-4 w-4" />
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
                        placeholder="Search by note"
                        value={historySearchInput}
                        onChange={(e) => setHistorySearchInput(e.target.value)}
                        className="max-w-sm cursor-pointer"
                      />
                    </div>
                    <DatePickerWithRange
                      date={historyDateRange}
                      setDate={handleHistoryDateRangeChange}
                      className="w-auto"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <PurchaseHistoryDataTable
                  data={paymentHistoryData.data.payments}
                  onView={handleViewHistory}
                  onEdit={handleEditHistory}
                  onDelete={handleDeleteHistory}
                  loading={isPending}
                />
                <Pagination
                  pagination={historyPagination}
                  currentPage={historyCurrentPage}
                  updateQuery={(key, value) =>
                    updateQuery("history", key, value)
                  }
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddPaymentHistoryDialog
        open={isAddHistoryDialogOpen}
        onOpenChange={setIsAddHistoryDialogOpen}
        onSubmit={handleAddHistory}
        suppliers={suppliersData.suppliers}
      />

      <ViewPaymentHistoryDialog
        open={isViewHistoryDialogOpen}
        onOpenChange={setIsViewHistoryDialogOpen}
        history={viewHistory}
        // suppliers={suppliersData.suppliers}
      />

      <EditPaymentHistoryDialog
        open={isEditHistoryDialogOpen}
        onOpenChange={setIsEditHistoryDialogOpen}
        onSubmit={handleUpdateHistory}
        history={editHistory}
        suppliers={suppliersData.suppliers}
      />

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Purchase Deletion</DialogTitle>
            <DialogDescription>
              If you delete this purchase, related purchase products stock will
              also be adjusted. Are you sure you want to proceed?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeletePurchase}
              disabled={isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isDeleteHistoryDialogOpen}
        onOpenChange={setIsDeleteHistoryDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Payment History Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this payment history record? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteHistoryDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteHistory}
              disabled={isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
