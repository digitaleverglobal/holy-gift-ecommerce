"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Search,
  Filter,
  Percent,
  DollarSign,
  Calendar,
  AlertCircle,
  TrendingUp,
  Copy,
  Check,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
// import { Coupon, CouponsPartialResponse } from "../types/coupon.types";
import { Coupon, deleteCoupon, getCoupons } from "../lib/api/couponServices";
import { AddCouponDialog } from "./AddCouponModal";
import { ViewCouponDialog } from "./ViewCouponModal";
import { EditCouponDialog } from "./EditCouponModal";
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

interface CouponsPageProps {
  couponsData: {
    coupons: Coupon[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

export default function CouponsPage({ couponsData }: CouponsPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams.get("search") || "";
  const discountTypeFilter = searchParams.get("discount_type") || "all";
  const statusFilter = searchParams.get("status") || "all";
  const sortField = searchParams.get("sort") || "created_at";
  const sortDirection = searchParams.get("order") || "desc";
  const currentPage = Number(searchParams.get("page") || 1);

  // State management
  const [searchInput, setSearchInput] = useState(search);
  const [discountType, setDiscountType] = useState(discountTypeFilter);
  const [status, setStatus] = useState(statusFilter);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewCoupon, setViewCoupon] = useState<Coupon | null>(null);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [deleteCouponData, setDeleteCouponData] = useState<Coupon | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const debouncedSearch = useDebounce(searchInput, 300);
  const coupons = couponsData.coupons;
  const pagination = couponsData.pagination;

  // Statistics calculation
  const stats = {
    total: coupons.length,
    active: coupons.filter(
      (coupon) =>
        new Date(coupon.expiry_date) >= new Date() &&
        coupon.used_count < coupon.maximum_use
    ).length,
    expired: coupons.filter(
      (coupon) => new Date(coupon.expiry_date) < new Date()
    ).length,
    exhausted: coupons.filter(
      (coupon) => coupon.used_count >= coupon.maximum_use
    ).length,
  };

  // Update query params
  const updateQuery = (key: string, value: string | null | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    // Reset page when non-page parameters change
    if (key !== "page") {
      params.delete("page");
    }
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  // Sync debounced search
  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch]);

  // Coupon status helper
  const isCouponExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date();
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (isCouponExpired(coupon.expiry_date)) return "expired";
    if (coupon.maximum_use <= coupon.used_count) return "exhausted";
    return "active";
  };

  // Action handlers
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

  const handleDeleteCoupon = async () => {
    if (!deleteCouponData) return;
    try {
      const response = await deleteCoupon(deleteCouponData._id);
      if (response.success) {
        toast.success("Coupon deleted successfully");
        router.refresh();
      } else {
        toast.error("Failed to delete coupon");
      }
    } catch (error: any) {
      toast.error(
        error.response?.data?.error.message || "Failed to delete coupon"
      );
    } finally {
      setDeleteCouponData(null);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleSort = (field: string) => {
    const newDirection =
      sortField === field && sortDirection === "asc" ? "desc" : "asc";
    updateQuery("sort", field);
    updateQuery("order", newDirection);
  };

  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Coupon Management
            </h1>
            <p className="text-muted-foreground">
              Manage your discount coupons and promotional codes effectively.
            </p>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Coupons
              </CardTitle>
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
          <Card>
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
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Expired Coupons
              </CardTitle>
              <AlertCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.expired}
              </div>
              <p className="text-xs text-muted-foreground">Past expiry date</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Exhausted Coupons
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-orange-500" />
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
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-10 cursor-pointer"
                  />
                </div>
              </div>
              <Select
                value={discountType}
                onValueChange={(value) => {
                  setDiscountType(value);
                  updateQuery("discount_type", value);
                }}
              >
                <SelectTrigger className="w-full md:w-[200px] cursor-pointer">
                  <SelectValue placeholder="Discount Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="cursor-pointer">
                    All Types
                  </SelectItem>
                  <SelectItem value="percentage" className="cursor-pointer">
                    Percentage
                  </SelectItem>
                  <SelectItem value="amount" className="cursor-pointer">
                    Fixed Amount
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  updateQuery("status", value);
                }}
              >
                <SelectTrigger className="w-full md:w-[200px] cursor-pointer">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="cursor-pointer">
                    All Status
                  </SelectItem>
                  <SelectItem value="active" className="cursor-pointer">
                    Active
                  </SelectItem>
                  <SelectItem value="expired" className="cursor-pointer">
                    Expired
                  </SelectItem>
                  <SelectItem value="exhausted" className="cursor-pointer">
                    Exhausted
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={() => setIsAddDialogOpen(true)}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 cursor-pointer"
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
              Showing {coupons.length} of {pagination.total} coupons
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
                        Coupon Code{" "}
                        {sortField === "coupon_code"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("description")}
                    >
                      <div className="flex items-center gap-2">
                        Description{" "}
                        {sortField === "description"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("discount_type")}
                    >
                      <div className="flex items-center gap-2">
                        Discount{" "}
                        {sortField === "discount_type"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("maximum_use")}
                    >
                      <div className="flex items-center gap-2">
                        Usage{" "}
                        {sortField === "maximum_use"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("expiry_date")}
                    >
                      <div className="flex items-center gap-2">
                        Expiry Date{" "}
                        {sortField === "expiry_date"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"}
                      </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coupons.map((coupon) => {
                    const status = getCouponStatus(coupon);
                    const usagePercentage =
                      (coupon.used_count / coupon.maximum_use) * 100;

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
                                : `$${coupon.coupon_amount}`}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">
                                {coupon.used_count} / {coupon.maximum_use}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1">
                              <div
                                className={`h-1 rounded-full transition-all duration-300 ${
                                  usagePercentage >= 100
                                    ? "bg-red-500"
                                    : usagePercentage >= 80
                                    ? "bg-orange-500"
                                    : "bg-green-500"
                                }`}
                                style={{
                                  width: `${Math.min(usagePercentage, 100)}%`,
                                }}
                              />
                            </div>
                          </div>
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
                                onClick={() => setViewCoupon(coupon)}
                                className="cursor-pointer"
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setEditCoupon(coupon)}
                                className="cursor-pointer"
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Coupon
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setDeleteCouponData(coupon);
                                  setIsDeleteDialogOpen(true);
                                }}
                                className="text-red-600 cursor-pointer"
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
            <Pagination
              pagination={pagination}
              currentPage={currentPage}
              updateQuery={updateQuery}
            />
          </CardContent>
        </Card>

        {/* Dialogs */}
        <AddCouponDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          onSuccess={() => router.refresh()}
        />
        <ViewCouponDialog
          coupon={viewCoupon}
          open={!!viewCoupon}
          onOpenChange={(open) => !open && setViewCoupon(null)}
        />
        <EditCouponDialog
          coupon={editCoupon}
          open={!!editCoupon}
          onOpenChange={(open) => !open && setEditCoupon(null)}
          onSuccess={() => router.refresh()}
        />
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Coupon Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this coupon? This action cannot
                be undone.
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
                onClick={handleDeleteCoupon}
                disabled={isPending}
              >
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
