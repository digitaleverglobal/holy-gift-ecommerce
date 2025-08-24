"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  Users,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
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
  DollarSign,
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
import {
  deleteSupplier,
  getSuppliers,
  GetSuppliersParams,
  getSuppliersSummary,
  Supplier,
} from "../lib/api/supplierServices";
import { useDebounce } from "@/hook/useDebounce";
import { SupplierStatsSkeleton } from "./SupplierStatsSkeleton";
import { SupplierTableSkeleton } from "./SupplierTableSkeleton";
import { AddSupplierDialog } from "./AddSupplierDialog";
import { ViewSupplierDialog } from "./ViewSupplierDialog";
import { EditSupplierDialog } from "./EditSupplierDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

type SortField = "name" | "email" | "phone" | "previous_due" | "created_at";
type SortOrder = "asc" | "desc";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [dueFilter, setDueFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSuppliers, setTotalSuppliers] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Summary stats
  const [stats, setStats] = useState({
    total_suppliers: 0,
    suppliers_with_due: 0,
    total_due_amount: 0,
    recent_suppliers: 0,
  });

  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewSupplier, setViewSupplier] = useState<Supplier | null>(null);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [deleteSupplierData, setDeleteSupplierData] = useState<Supplier | null>(
    null
  );

  // Debounce search term
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  // Fetch suppliers
  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const params: GetSuppliersParams = {
        page: currentPage,
        limit: 10,
        sort: sortField,
        order: sortOrder,
      };

      if (debouncedSearchTerm) {
        params.search = debouncedSearchTerm;
      }

      if (dueFilter === "with_due") {
        params.has_due = true;
      } else if (dueFilter === "no_due") {
        params.has_due = false;
      }

      const response = await getSuppliers(params);
      setSuppliers(response.data.suppliers);
      setTotalPages(response.data.pagination.totalPages);
      setTotalSuppliers(response.data.pagination.total);
    } catch (error: any) {
      console.error("Error fetching suppliers:", error);
      toast.error("Failed to fetch suppliers");
    } finally {
      setLoading(false);
    }
  };

  // Fetch summary stats
  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await getSuppliersSummary();
      setStats(response.data);
    } catch (error: any) {
      console.error("Error fetching stats:", error);
    } finally {
      setStatsLoading(false);
    }
  };

  // Effects
  useEffect(() => {
    fetchSuppliers();
  }, [currentPage, sortField, sortOrder, debouncedSearchTerm, dueFilter]);

  useEffect(() => {
    fetchStats();
  }, []);

  // Reset page when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, dueFilter]);

  // Handlers
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setCurrentPage(1);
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

  const handleDeleteSupplier = async () => {
    if (!deleteSupplierData) return;

    try {
      await deleteSupplier(deleteSupplierData._id);
      toast.success("Supplier deleted successfully");
      setDeleteSupplierData(null);
      fetchSuppliers();
      fetchStats();
    } catch (error: any) {
      console.error("Error deleting supplier:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to delete supplier"
      );
    }
  };

  const handleSuccess = () => {
    fetchSuppliers();
    fetchStats();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatPhone = (phone: number) => {
    const phoneStr = phone.toString();
    return phoneStr.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3");
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 opacity-50" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-4 w-4" />
    ) : (
      <ArrowDown className="h-4 w-4" />
    );
  };

  return (
    <div className="container mx-auto px-4">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">
              Supplier Management
            </h1>
            <p className="text-muted-foreground text-lg">
              Manage your supplier relationships and track outstanding payments.
            </p>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Supplier
          </Button>
        </div>

        {/* Stats Cards */}
        {statsLoading ? (
          <SupplierStatsSkeleton />
        ) : (
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Suppliers
                </CardTitle>
                <Users className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {stats.total_suppliers}
                </div>
                <p className="text-xs text-muted-foreground">
                  All registered suppliers
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-red-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  With Outstanding Due
                </CardTitle>
                <DollarSign className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {stats.suppliers_with_due}
                </div>
                <p className="text-xs text-muted-foreground">
                  Suppliers with pending payments
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-orange-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Outstanding
                </CardTitle>
                <DollarSign className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {formatCurrency(stats.total_due_amount)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total amount owed
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Recent Suppliers
                </CardTitle>
                <Users className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {stats.recent_suppliers}
                </div>
                <p className="text-xs text-muted-foreground">
                  Added this month
                </p>
              </CardContent>
            </Card>
          </div>
        )}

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
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={dueFilter} onValueChange={setDueFilter}>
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
            <p className="text-sm text-muted-foreground">
              Showing {suppliers.length} of {totalSuppliers} suppliers
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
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
                      {suppliers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="h-24 text-center">
                            No suppliers found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        suppliers.map((supplier) => (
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
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                      Page {currentPage} of {totalPages}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(1, prev - 1))
                        }
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(totalPages, prev + 1)
                          )
                        }
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <AddSupplierDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleSuccess}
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
        onSuccess={handleSuccess}
      />

      <DeleteConfirmDialog
        supplier={deleteSupplierData}
        open={!!deleteSupplierData}
        onOpenChange={(open) => !open && setDeleteSupplierData(null)}
        onConfirm={handleDeleteSupplier}
      />
    </div>
  );
}
