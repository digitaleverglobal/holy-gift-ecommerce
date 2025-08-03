"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Percent,
  DollarSign,
  Calendar,
  Users,
  Copy,
  Check,
} from "lucide-react";
import { format } from "date-fns";
import couponsData from "../data/coupons.json";
import { toast } from "sonner";
import { AddCouponModal } from "./AddCouponModal";
import { ViewCouponModal } from "./ViewCouponModal";
import { EditCouponModal } from "./EditCouponModal";

interface Coupon {
  _id: number;
  coupon_code: string;
  description: string;
  maximum_use: number;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: string;
  created_at: string;
  updated_at: string;
}

type SortField = keyof Coupon;
type SortDirection = "asc" | "desc";

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>(
    couponsData.map((coupon) => ({
      ...coupon,
      discount_type:
        coupon.discount_type === "percentage" ? "percentage" : "amount",
    }))
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [discountTypeFilter, setDiscountTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isCouponExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date();
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (isCouponExpired(coupon.expiry_date)) return "expired";
    if (coupon.maximum_use <= 0) return "exhausted";
    return "active";
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleCopyCouponCode = async (couponCode: string) => {
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopiedCode(couponCode);
      toast.success("Coupon code copied to clipboard");
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      toast.error("Failed to copy coupon code");
    }
  };

  const filteredAndSortedCoupons = useMemo(() => {
    const filtered = coupons.filter((coupon) => {
      const matchesSearch =
        coupon.coupon_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        coupon.description.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDiscountType =
        discountTypeFilter === "all" ||
        coupon.discount_type === discountTypeFilter;

      const couponStatus = getCouponStatus(coupon);
      const matchesStatus =
        statusFilter === "all" || couponStatus === statusFilter;

      return matchesSearch && matchesDiscountType && matchesStatus;
    });

    filtered.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      if (typeof aValue === "string") {
        aValue = aValue.toLowerCase();
        bValue = (bValue as string).toLowerCase();
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [
    coupons,
    searchTerm,
    discountTypeFilter,
    statusFilter,
    sortField,
    sortDirection,
  ]);

  const stats = useMemo(() => {
    const total = coupons.length;
    const active = coupons.filter(
      (coupon) => getCouponStatus(coupon) === "active"
    ).length;
    const expired = coupons.filter(
      (coupon) => getCouponStatus(coupon) === "expired"
    ).length;
    const exhausted = coupons.filter(
      (coupon) => getCouponStatus(coupon) === "exhausted"
    ).length;

    return { total, active, expired, exhausted };
  }, [coupons]);

  const handleAddCoupon = (
    newCoupon: Omit<Coupon, "_id" | "created_at" | "updated_at">
  ) => {
    const coupon: Coupon = {
      ...newCoupon,
      _id: Math.max(...coupons.map((c) => c._id)) + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setCoupons([...coupons, coupon]);
    toast.success("Coupon added successfully");
  };

  const handleEditCoupon = (updatedCoupon: Coupon) => {
    setCoupons(
      coupons.map((coupon) =>
        coupon._id === updatedCoupon._id
          ? { ...updatedCoupon, updated_at: new Date().toISOString() }
          : coupon
      )
    );
    toast.success("Coupon updated successfully");
  };

  const handleDeleteCoupon = () => {
    if (couponToDelete) {
      setCoupons(coupons.filter((coupon) => coupon._id !== couponToDelete._id));
      toast.success("Coupon deleted successfully");
      // Reset delete dialog state
      setDeleteDialogOpen(false);
      setCouponToDelete(null);
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return "↕️";
    return sortDirection === "asc" ? "↑" : "↓";
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
          Coupon Management
        </h1>
        <p className="text-muted-foreground text-lg">
          Manage your discount coupons and promotional codes
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Coupons</CardTitle>
            <Percent className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {stats.total}
            </div>
            <p className="text-xs text-muted-foreground">
              All coupons in system
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Coupons
            </CardTitle>
            <Calendar className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.active}
            </div>
            <p className="text-xs text-muted-foreground">Currently usable</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Expired Coupons
            </CardTitle>
            <Calendar className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {stats.expired}
            </div>
            <p className="text-xs text-muted-foreground">Past expiry date</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Exhausted Coupons
            </CardTitle>
            <Users className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {stats.exhausted}
            </div>
            <p className="text-xs text-muted-foreground">
              Maximum uses reached
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters & Search
          </CardTitle>
          <CardDescription>
            Search and filter coupons by various criteria
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search by coupon code or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select
              value={discountTypeFilter}
              onValueChange={setDiscountTypeFilter}
            >
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Discount Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="percentage">Percentage</SelectItem>
                <SelectItem value="amount">Fixed Amount</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="exhausted">Exhausted</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Coupon
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Coupons Table */}
      <Card>
        <CardHeader>
          <CardTitle>Coupons List</CardTitle>
          <CardDescription>
            Showing {filteredAndSortedCoupons.length} of {coupons.length}{" "}
            coupons
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead
                    className="cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleSort("coupon_code")}
                  >
                    <div className="flex items-center gap-2">
                      Coupon Code {getSortIcon("coupon_code")}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleSort("description")}
                  >
                    <div className="flex items-center gap-2">
                      Description {getSortIcon("description")}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleSort("discount_type")}
                  >
                    <div className="flex items-center gap-2">
                      Discount {getSortIcon("discount_type")}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleSort("maximum_use")}
                  >
                    <div className="flex items-center gap-2">
                      Max Uses {getSortIcon("maximum_use")}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleSort("expiry_date")}
                  >
                    <div className="flex items-center gap-2">
                      Expiry Date {getSortIcon("expiry_date")}
                    </div>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedCoupons.map((coupon) => {
                  const status = getCouponStatus(coupon);
                  return (
                    <TableRow key={coupon._id} className="hover:bg-muted/50">
                      <TableCell>
                        <div
                          className="font-mono font-semibold text-purple-600 cursor-pointer hover:text-purple-800 transition-colors flex items-center gap-2"
                          onClick={() =>
                            handleCopyCouponCode(coupon.coupon_code)
                          }
                          title="Click to copy coupon code"
                        >
                          {coupon.coupon_code}
                          {copiedCode === coupon.coupon_code ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4 opacity-50 hover:opacity-100" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div
                          className="max-w-xs truncate"
                          title={coupon.description}
                        >
                          {coupon.description}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {coupon.discount_type === "percentage" ? (
                            <Percent className="h-4 w-4 text-blue-500" />
                          ) : (
                            <DollarSign className="h-4 w-4 text-green-500" />
                          )}
                          <span className="font-semibold">
                            {coupon.discount_type === "percentage"
                              ? `${coupon.coupon_amount}%`
                              : `${coupon.coupon_amount}`}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`font-medium ${
                            coupon.maximum_use <= 0
                              ? "text-red-600"
                              : "text-green-600"
                          }`}
                        >
                          {coupon.maximum_use.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div
                            className={`font-medium ${
                              isCouponExpired(coupon.expiry_date)
                                ? "text-red-600"
                                : "text-green-600"
                            }`}
                          >
                            {format(
                              new Date(coupon.expiry_date),
                              "MMM dd, yyyy"
                            )}
                          </div>
                          <div className="text-muted-foreground">
                            {format(new Date(coupon.expiry_date), "HH:mm")}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            status === "active"
                              ? "bg-green-100 text-green-800 hover:bg-green-100"
                              : status === "expired"
                              ? "bg-red-100 text-red-800 hover:bg-red-100"
                              : "bg-orange-100 text-orange-800 hover:bg-orange-100"
                          }
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedCoupon(coupon);
                                setIsViewModalOpen(true);
                              }}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedCoupon(coupon);
                                setIsEditModalOpen(true);
                              }}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Coupon
                            </DropdownMenuItem>
                            {/* <DropdownMenuItem
                              onClick={() =>
                                handleCopyCouponCode(coupon.coupon_code)
                              }
                            >
                              <Copy className="mr-2 h-4 w-4" />
                              Copy Code
                            </DropdownMenuItem> */}
                            <DropdownMenuItem
                              onClick={() => {
                                setCouponToDelete(coupon);
                                setDeleteDialogOpen(true);
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <AddCouponModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddCoupon}
      />

      {selectedCoupon && (
        <>
          <ViewCouponModal
            isOpen={isViewModalOpen}
            onClose={() => {
              setIsViewModalOpen(false);
              setSelectedCoupon(null);
            }}
            coupon={selectedCoupon}
          />

          <EditCouponModal
            isOpen={isEditModalOpen}
            onClose={() => {
              setIsEditModalOpen(false);
              setSelectedCoupon(null);
            }}
            coupon={selectedCoupon}
            onEdit={handleEditCoupon}
          />
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              coupon "{couponToDelete?.coupon_code}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCoupon}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
