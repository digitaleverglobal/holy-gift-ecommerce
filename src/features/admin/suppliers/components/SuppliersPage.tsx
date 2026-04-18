"use client";

import { useState, useEffect, useTransition, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { formatPhoneBangladeshi } from "@/utils/phoneFormatter";
import { Input } from "@/components/ui/input";
import { Plus, Search, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Copy,
  Check,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { deleteSupplier } from "../lib/api/supplierServices";
import { useDebounce } from "@/hook/useDebounce";
import { SupplierStatsSkeleton } from "./SupplierStatsSkeleton";
import { SupplierTableSkeleton } from "./SupplierTableSkeleton";
import { AddSupplierDialog } from "./AddSupplierDialog";
import { ViewSupplierDialog } from "./ViewSupplierDialog";
import { EditSupplierDialog } from "./EditSupplierDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import {
  Supplier,
  SuppliersPartialResponse,
  SupplierSummaryResponse,
} from "../types/supplier.types";
import SupplierSummary from "./SupplierSummary";
import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/Shared/Pagination";
import { formatCurrency } from "@/utils/formatCurrency";
import { PERMISSIONS } from "../../permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

type SortField = "name" | "email" | "phone" | "previous_due" | "created_at";
type SortOrder = "asc" | "desc";

export default function SuppliersPage({
  suppliersData,
  suppliersSummaryResponse,
}: {
  suppliersData: SuppliersPartialResponse;
  suppliersSummaryResponse: Promise<SupplierSummaryResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams.get("search") || "";
  const dueFilter = searchParams.get("has_due") || "all";
  const sortField = (searchParams.get("sort") as SortField) || "created_at";
  const sortOrder = (searchParams.get("order") as SortOrder) || "desc";

  // State
  const [searchInput, setSearchInput] = useState(search);
  const [dueStatus, setDueStatus] = useState(dueFilter);
  const [sort, setSort] = useState<SortField>(sortField);
  const [order, setOrder] = useState<SortOrder>(sortOrder);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewSupplier, setViewSupplier] = useState<Supplier | null>(null);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [deleteSupplierData, setDeleteSupplierData] = useState<Supplier | null>(
    null
  );
  const [isPending, startTransition] = useTransition();
  // Local state for suppliers to enable client-side sorting
  const [sortedSuppliers, setSortedSuppliers] = useState<Supplier[]>(
    suppliersData.suppliers
  );

  const debouncedSearch = useDebounce(searchInput, 300);
  const pagination = suppliersData.pagination;

  // Update sortedSuppliers when suppliersData changes (e.g., due to server-side filtering or pagination)
  useEffect(() => {
    setSortedSuppliers([...suppliersData.suppliers]);
  }, [suppliersData.suppliers]);

  // Update query params for non-sorting filters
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
  }, [debouncedSearch, search]);

  // Handle filter changes
  const handleDueStatusChange = (value: string) => {
    setDueStatus(value);
    updateQuery("has_due", value === "all" ? null : value);
  };

  // Handle client-side sort
  const handleSort = (field: SortField) => {
    const newOrder = sort === field && order === "asc" ? "desc" : "asc";
    setSort(field);
    setOrder(newOrder);

    // Perform client-side sorting
    const sorted = [...sortedSuppliers].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle specific field types
      if (field === "previous_due") {
        aValue = Number(aValue);
        bValue = Number(bValue);
      } else if (field === "created_at") {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      } else {
        // Convert strings to lowercase for case-insensitive sorting
        aValue = aValue.toString().toLowerCase();
        bValue = bValue.toString().toLowerCase();
      }

      if (aValue < bValue) return newOrder === "asc" ? -1 : 1;
      if (aValue > bValue) return newOrder === "asc" ? 1 : -1;
      return 0;
    });

    setSortedSuppliers(sorted);
  };

  // Action handlers
  const handleAddSupplier = () => {
    router.refresh();
    setIsAddDialogOpen(false);
    toast.success("Supplier created successfully");
  };

  const handleEditSupplier = () => {
    router.refresh();
    setEditSupplier(null);
    toast.success("Supplier updated successfully");
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    try {
      await deleteSupplier(supplierId);
      router.refresh();
      setDeleteSupplierData(null);
      toast.success("Supplier deleted successfully");
    } catch (error: any) {
      console.error("Error deleting supplier:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to delete supplier"
      );
    }
  };

  const formatPhone = (phone: string | number) => {
    return formatPhoneBangladeshi(phone);
  };

  const getSortIcon = (field: SortField) => {
    if (sort !== field) {
      return <ArrowUpDown className="h-4 w-4 opacity-50" />;
    }
    return order === "asc" ? (
      <ArrowUp className="h-4 w-4" />
    ) : (
      <ArrowDown className="h-4 w-4" />
    );
  };

  const handleCopy = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      toast.success(`${fieldName} copied to clipboard`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      toast.error(`Failed to copy ${fieldName}`);
    }
  };

  return (
    <div className=" mx-auto ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold  ">Supplier Management</h1>
            <p className="text-muted-foreground text-base">
              Manage your supplier relationships and track outstanding payments.
            </p>
          </div>
          <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPLIER.ADD}>
            <Button onClick={() => setIsAddDialogOpen(true)} className="">
              <Plus className="h-4 w-4" />
              Add Supplier
            </Button>
          </StrictUserPermissionsWrapper>
        </div>

        {/* Stats */}
        <Suspense fallback={<SupplierStatsSkeleton />}>
          <SupplierSummary
            suppliersSummaryResponse={suppliersSummaryResponse}
          />
        </Suspense>

        {/* Search and Filter */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Search & Filter
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search suppliers by name..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={dueStatus} onValueChange={handleDueStatusChange}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder="Filter by due status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Suppliers</SelectItem>
                  <SelectItem value="with_due">With Outstanding Due</SelectItem>
                  <SelectItem value="no_due">No Outstanding Due</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Suppliers Table */}
        <Card>
          <CardHeader>
            <CardTitle>Suppliers List</CardTitle>
          </CardHeader>
          <CardContent>
            {isPending ? (
              <SupplierTableSkeleton />
            ) : (
              <>
                <div className="rounded-md border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead
                          className="cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("name")}
                        >
                          <div className="flex items-center gap-2">
                            Supplier Name
                            {getSortIcon("name")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("email")}
                        >
                          <div className="flex items-center gap-2">
                            Email
                            {getSortIcon("email")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("phone")}
                        >
                          <div className="flex items-center gap-2">
                            Phone
                            {getSortIcon("phone")}
                          </div>
                        </TableHead>
                        <TableHead>Address</TableHead>
                        <TableHead
                          className="cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("previous_due")}
                        >
                          <div className="flex items-center gap-2">
                            Previous Due
                            {getSortIcon("previous_due")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("created_at")}
                        >
                          <div className="flex items-center gap-2">
                            Created
                            {getSortIcon("created_at")}
                          </div>
                        </TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedSuppliers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="h-24 text-center">
                            No suppliers found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        sortedSuppliers.map((supplier) => (
                          <TableRow
                            key={supplier._id}
                            className="hover:bg-muted/50"
                          >
                            <TableCell>
                              <div
                                className="font-medium cursor-pointer hover:text-primary transition-colors flex items-center gap-2"
                                onClick={() =>
                                  handleCopy(
                                    supplier.name,
                                    `${supplier.name} name`
                                  )
                                }
                                title="Click to copy supplier name"
                              >
                                {supplier.name}
                                {copiedField === `${supplier.name} name` ? (
                                  <Check className="h-4 w-4 text-green-500" />
                                ) : (
                                  <Copy className="h-4 w-4 opacity-50 hover:opacity-100" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">
                                  {supplier.email}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div
                                className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                                onClick={() =>
                                  handleCopy(
                                    supplier.phone.toString(),
                                    `${supplier.name} phone`
                                  )
                                }
                                title="Click to copy phone number"
                              >
                                <Phone className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-mono">
                                  {formatPhone(supplier.phone)}
                                </span>
                                {copiedField === `${supplier.name} phone` ? (
                                  <Check className="h-4 w-4 text-green-500" />
                                ) : (
                                  <Copy className="h-4 w-4 opacity-50 hover:opacity-100" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-start gap-2">
                                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                                <span
                                  className="text-sm max-w-[200px] truncate"
                                  title={supplier.address}
                                >
                                  {supplier.address}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  supplier.previous_due > 0
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="font-mono"
                              >
                                {formatCurrency(supplier.previous_due)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm text-muted-foreground">
                                {new Date(
                                  supplier.created_at
                                ).toLocaleDateString()}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    className="h-8 w-8 p-0"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setViewSupplier(supplier)}
                                  >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setEditSupplier(supplier)}
                                  >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Supplier
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setDeleteSupplierData(supplier)
                                    }
                                    className="text-destructive"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <Pagination
                  pagination={pagination}
                  currentPage={pagination.page}
                  updateQuery={updateQuery}
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <AddSupplierDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleAddSupplier}
      />
      <ViewSupplierDialog
        supplier={viewSupplier}
        open={!!viewSupplier}
        onOpenChange={(open) => !open && setViewSupplier(null)}
      />
      <EditSupplierDialog
        supplier={editSupplier}
        open={!!editSupplier}
        onOpenChange={(open) => !open && setEditSupplier(null)}
        onSuccess={handleEditSupplier}
      />
      <DeleteConfirmDialog
        supplier={deleteSupplierData}
        open={!!deleteSupplierData}
        onOpenChange={(open) => !open && setDeleteSupplierData(null)}
        onConfirm={() =>
          deleteSupplierData && handleDeleteSupplier(deleteSupplierData._id)
        }
      />
    </div>
  );
}
