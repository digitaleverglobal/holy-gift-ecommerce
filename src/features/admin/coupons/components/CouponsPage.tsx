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
  Package,
  ShoppingBag,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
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
import CouponSummary from "./CouponSummary";
import { PERMISSIONS } from "../../permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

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
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewCoupon, setViewCoupon] = useState<Coupon | null>(null);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [deleteCouponData, setDeleteCouponData] = useState<Coupon | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const debouncedSearch = useDebounce(searchInput, 300);
  const coupons = couponsData.coupons;
  const pagination = couponsData.pagination;

  // Coupon status helper
  const isCouponExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date();
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (isCouponExpired(coupon.expiry_date)) return "expired";
    if (coupon.maximum_use <= coupon.used_count) return "exhausted";
    return "active";
  };

  // Client-side status filtering
  const filteredCoupons =
    status === "all"
      ? coupons
      : coupons.filter((coupon) => {
          const couponStatus = getCouponStatus(coupon);
          return couponStatus === status;
        });

  // Statistics calculation based on filtered coupons
  // const stats = {
  //   total: coupons.length,
  //   active: coupons.filter(
  //     (coupon) =>
  //       new Date(coupon.expiry_date) >= new Date() &&
  //       coupon.used_count < coupon.maximum_use
  //   ).length,
  //   expired: coupons.filter(
  //     (coupon) => new Date(coupon.expiry_date) < new Date()
  //   ).length,
  //   exhausted: coupons.filter(
  //     (coupon) => coupon.used_count >= coupon.maximum_use
  //   ).length,
  // };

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

  // Custom copy handler with visual feedback
  const handleCopyWithFeedback = async (text: string, itemId: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedItems((prev) => new Set(prev).add(itemId));
      toast.success("Coupon code copied to clipboard");

      // Reset the tick after 2 seconds
      setTimeout(() => {
        setCopiedItems((prev) => {
          const newSet = new Set(prev);
          newSet.delete(itemId);
          return newSet;
        });
      }, 2000);
    } else {
      toast.error("Failed to copy to clipboard");
    }
  };

  // Robust copy to clipboard function with fallback
  const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
      // Try modern clipboard API first
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }

      // Fallback to older method
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const result = document.execCommand("copy");
      document.body.removeChild(textArea);

      return result;
    } catch (error) {
      console.error("Failed to copy text:", error);

      // Final fallback - try to select text manually
      try {
        const selection = window.getSelection();
        const range = document.createRange();
        const span = document.createElement("span");
        span.textContent = text;
        span.style.position = "fixed";
        span.style.left = "-999999px";
        document.body.appendChild(span);
        range.selectNode(span);
        selection?.removeAllRanges();
        selection?.addRange(range);
        const result = document.execCommand("copy");
        document.body.removeChild(span);
        return result;
      } catch (fallbackError) {
        console.error("Fallback copy method failed:", fallbackError);
      }

      return false;
    }
  };

  // CopyButton component with tick feedback
  const CopyButton = ({
    text,
    itemId,
    size = 16,
    className = "cursor-pointer",
  }: {
    text: string;
    itemId: string;
    size?: number;
    className?: string;
  }) => {
    const isCopied = copiedItems.has(itemId);

    return (
      <div
        className={`${className} ${isCopied ? "text-green-600" : ""}`}
        onClick={() => handleCopyWithFeedback(text, itemId)}
      >
        {isCopied ? (
          <Check
            size={size}
            className="animate-in fade-in-0 zoom-in-95 duration-200"
          />
        ) : (
          <Copy size={size} />
        )}
      </div>
    );
  };

  // Action handlers - keeping the old function for backward compatibility
  const handleCopyCouponCode = async (couponCode: string) => {
    await handleCopyWithFeedback(couponCode, `coupon-${couponCode}`);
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
            <h1 className="text-2xl font-semibold tracking-tight ">
              Coupon Management
            </h1>
            <p className="text-muted-foreground">
              Manage your discount coupons and promotional codes effectively.
            </p>
          </div>
        </div>

        {/* Statistics Cards */}
        {/* <CouponSummary stats={stats} /> */}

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

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.COUPONS.VIEW}
              >
                <Button
                  onClick={() => setIsAddDialogOpen(true)}
                  className=" cursor-pointer"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Coupon
                </Button>
              </StrictUserPermissionsWrapper>
            </div>
          </CardContent>
        </Card>

        {/* Coupons Table */}
        <Card>
          <CardHeader>
            <CardTitle>Coupons List</CardTitle>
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
                        {/* {sortField === "coupon_code"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"} */}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("description")}
                    >
                      <div className="flex items-center gap-2">
                        Description{" "}
                        {/* {sortField === "description"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"} */}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("discount_type")}
                    >
                      <div className="flex items-center gap-2">
                        Discount{" "}
                        {/* {sortField === "discount_type"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"} */}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("maximum_use")}
                    >
                      <div className="flex items-center gap-2">
                        Usage{" "}
                        {/* {sortField === "maximum_use"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"} */}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => handleSort("expiry_date")}
                    >
                      <div className="flex items-center gap-2">
                        Expiry Date{" "}
                        {/* {sortField === "expiry_date"
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : "↕️"} */}
                      </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applicability</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCoupons.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No coupons found. Try adjusting your filters or create a
                        new coupon.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCoupons.map((coupon) => {
                      const status = getCouponStatus(coupon);
                      const usagePercentage =
                        (coupon.used_count / coupon.maximum_use) * 100;

                      return (
                        <TableRow
                          key={coupon._id}
                          className="hover:bg-muted/50"
                        >
                          <TableCell>
                            <div className="font-mono font-semibold text-gray-600 transition-colors flex items-center gap-2">
                              <span>{coupon.coupon_code}</span>
                              <CopyButton
                                text={coupon.coupon_code}
                                itemId={`coupon-${coupon.coupon_code}`}
                                size={16}
                                className="cursor-pointer opacity-50 hover:opacity-100 transition-opacity"
                              />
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
                              {/* {coupon.discount_type === "percentage" ? (
                              <Percent className="h-4 w-4 text-blue-500" />
                            ) : (
                              <DollarSign className="h-4 w-4 text-green-500" />
                            )} */}
                              <span className="font-semibold">
                                {coupon.discount_type === "percentage"
                                  ? `${coupon.coupon_amount} %`
                                  : `৳ ${coupon.coupon_amount}`}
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
                          <TableCell>
                            <div className="space-y-2 max-w-xs">
                              {coupon.applicable_type === "all" ? (
                                <Badge variant="outline" className="bg-gray-100">
                                  All Products
                                </Badge>
                              ) : coupon.applicable_type === "products" ? (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1 text-sm font-medium text-purple-700">
                                    <Package className="h-3 w-3" />
                                    {(coupon.applicable_products?.length || 0)} product{((coupon.applicable_products?.length || 0) !== 1) ? "s" : ""}
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    {(coupon.applicable_products || []).map((product: any) => (
                                      <Badge key={typeof product === "string" ? product : product._id} variant="secondary" className="bg-purple-50 text-purple-700 border border-purple-200 justify-start">
                                        {typeof product === "string" ? product : product.title}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1 text-sm font-medium text-blue-700">
                                    <ShoppingBag className="h-3 w-3" />
                                    {(coupon.applicable_categories?.length || 0)} categor{(coupon.applicable_categories?.length || 0) === 1 ? "y" : "ies"}
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    {(coupon.applicable_categories || []).map((category: any) => (
                                      <Badge key={typeof category === "string" ? category : category._id} variant="secondary" className="bg-blue-50 text-blue-700 border border-blue-200 justify-start">
                                        {typeof category === "string" ? category : category.title}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <StrictUserPermissionsWrapper
                                  permission={PERMISSIONS.COUPONS.VIEW}
                                >
                                  <DropdownMenuItem
                                    onClick={() => setViewCoupon(coupon)}
                                    className="cursor-pointer"
                                  >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                </StrictUserPermissionsWrapper>

                                <StrictUserPermissionsWrapper
                                  permission={PERMISSIONS.COUPONS.VIEW}
                                >
                                  <DropdownMenuItem
                                    onClick={() => setEditCoupon(coupon)}
                                    className="cursor-pointer"
                                  >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Coupon
                                  </DropdownMenuItem>
                                </StrictUserPermissionsWrapper>

                                <StrictUserPermissionsWrapper
                                  permission={PERMISSIONS.COUPONS.VIEW}
                                >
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
                                </StrictUserPermissionsWrapper>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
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
