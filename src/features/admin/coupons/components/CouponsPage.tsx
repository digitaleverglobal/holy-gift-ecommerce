"use client";

import { useState, useEffect, useMemo } from "react";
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
  Copy,
  Check,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import {
  Coupon,
  deleteCoupon,
  getCoupons,
  getCouponsSummary,
} from "../lib/api/couponServices";
import { useDebounce } from "@/hook/useDebounce";
import { AddCouponDialog } from "./AddCouponModal";
import { ViewCouponDialog } from "./ViewCouponModal";
import { EditCouponDialog } from "./EditCouponModal";
import { DeleteConfirmDialog } from "./DeleteConfirmDialoug";

type SortField =
  | "coupon_code"
  | "description"
  | "discount_type"
  | "maximum_use"
  | "expiry_date"
  | "created_at";
type SortDirection = "asc" | "desc";

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [discountTypeFilter, setDiscountTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewCoupon, setViewCoupon] = useState<Coupon | null>(null);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [deleteCouponData, setDeleteCouponData] = useState<Coupon | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    expired: 0,
    exhausted: 0,
  });

  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const isCouponExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date();
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (isCouponExpired(coupon.expiry_date)) return "expired";
    if (coupon.maximum_use <= coupon.used_count) return "exhausted";
    return "active";
  };

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const response = await getCoupons({
        search: debouncedSearchTerm || undefined,
        sort: sortField,
        order: sortDirection,
      });

      if (response.success) {
        setCoupons(response.data.coupons);
      } else {
        toast.error("Failed to fetch coupons");
      }
    } catch (error: any) {
      console.error("Error fetching coupons:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to fetch coupons"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await getCouponsSummary();
      console.log("Coupon stats response:", response);

      if (response.success && Array.isArray(response.data.coupons)) {
        const coupons = response.data.coupons;

        const total = coupons.length;
        const today = new Date();

        let active = 0;
        let expired = 0;
        let exhausted = 0;

        coupons.forEach((coupon: any) => {
          const expiryDate = new Date(coupon.expiry_date);

          const isExpired = expiryDate < today;
          const isExhausted =
            typeof coupon.used_count === "number" &&
            typeof coupon.maximum_use === "number" &&
            coupon.used_count >= coupon.maximum_use;

          if (isExpired) {
            expired++;
          } else if (coupon.status === "active" && !isExhausted) {
            // Only count as active if not expired or exhausted
            active++;
          }

          if (isExhausted) {
            exhausted++;
          }
        });

        setStats({
          total,
          active,
          expired,
          exhausted,
        });
      }
    } catch (error: any) {
      console.error("Error fetching coupon stats:", error);
    }
  };

  useEffect(() => {
    // fetchCoupons();
  }, [debouncedSearchTerm, sortField, sortDirection]);

  useEffect(() => {
    fetchStats();
  }, [coupons]);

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

  const handleDeleteCoupon = async () => {
    if (!deleteCouponData) return;

    setDeleteLoading(true);
    try {
      const response = await deleteCoupon(deleteCouponData._id);

      if (response.success) {
        toast.success("Coupon deleted successfully");
        setCoupons(
          coupons.filter((coupon) => coupon._id !== deleteCouponData._id)
        );
        setDeleteCouponData(null);
      } else {
        toast.error("Failed to delete coupon");
      }
    } catch (error: any) {
      console.error("Error deleting coupon:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to delete coupon"
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const filteredAndSortedCoupons = useMemo(() => {
    return coupons.filter((coupon) => {
      const matchesDiscountType =
        discountTypeFilter === "all" ||
        coupon.discount_type === discountTypeFilter;

      const couponStatus = getCouponStatus(coupon);
      const matchesStatus =
        statusFilter === "all" || couponStatus === statusFilter;

      return matchesDiscountType && matchesStatus;
    });
  }, [coupons, discountTypeFilter, statusFilter]);

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return "↕️";
    return sortDirection === "asc" ? "↑" : "↓";
  };

  if (loading) {
    return (
      <div className="container mx-auto">
        <div className="mb-8">
          <Skeleton className="h-10 w-80 mb-2" />
          <Skeleton className="h-6 w-96" />
        </div>

        {/* Statistics Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters Skeleton */}
        <Card className="mb-6">
          <CardHeader>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-full md:w-[200px]" />
              <Skeleton className="h-10 w-full md:w-[200px]" />
              <Skeleton className="h-10 w-full md:w-[140px]" />
            </div>
          </CardContent>
        </Card>

        {/* Table Skeleton */}
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-8 w-8" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-primary mb-2">
          Coupon Management
        </h1>
        <p className="text-muted-foreground text-lg">
          Manage your discount coupons and promotional codes
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="">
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

        <Card className="">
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

        <Card className="">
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

        <Card className="">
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
              onClick={() => setIsAddDialogOpen(true)}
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
                      Usage {getSortIcon("maximum_use")}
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
                              onClick={() => setDeleteCouponData(coupon)}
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
        </CardContent>
      </Card>

      {/* Dialogs */}
      <AddCouponDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={fetchCoupons}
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
        onSuccess={fetchCoupons}
      />

      <DeleteConfirmDialog
        coupon={deleteCouponData}
        open={!!deleteCouponData}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteCouponData(null);
          }
        }}
        onConfirm={handleDeleteCoupon}
        isLoading={deleteLoading}
      />
    </div>
  );
}
