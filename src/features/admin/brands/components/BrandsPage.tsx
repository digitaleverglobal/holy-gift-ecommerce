"use client";

import { useState, useEffect, useTransition, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BrandDataTable } from "./BrandDataTable";
import { AddBrandDialog } from "./AddBrandDialog";
import { ViewBrandDialog } from "./ViewBrandDialog";
import { EditBrandDialog } from "./EditBrandDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { toast } from "sonner";
import { deleteBrand, updateBrand } from "../lib/api/brandService";
import { StatsCardsSkeleton } from "@/features/admin/expenses/expense/components/skeletons/StatsCardsSkeleton";
import BrandsSummaryCard from "./BrandsSummaryCard";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";
import {
  Brand,
  BrandsPartialResponse,
  BrandSummaryResponse,
} from "../types/brands.types";
import { IUserSession, useHasPermission } from "@/hook/useHasPermission";
import { PERMISSIONS } from "../../permission/lib/constants";
import { ErrorPermissions } from "../../permission/components/ErrorPermissions";
import { AccessDenied } from "../../permission/components/AccessDenied";
import BrandSkeleton from "./BrandSkeleton";

interface BrandsTabProps {
  brandsData: BrandsPartialResponse;
  brandsSummaryResponse: Promise<BrandSummaryResponse>;
  user: IUserSession;
}

export function BrandsPage({
  brandsData,
  brandsSummaryResponse,
  user,
}: BrandsTabProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize filter states from query params
  const search = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "all";

  // Dialog states
  const [isAddBrandDialogOpen, setIsAddBrandDialogOpen] = useState(false);
  const [viewBrand, setViewBrand] = useState<Brand | null>(null);
  const [editBrand, setEditBrand] = useState<Brand | null>(null);
  const [deleteBrandItem, setDeleteBrandItem] = useState<Brand | null>(null);
  const [searchInput, setSearchInput] = useState(search);
  const [status, setStatus] = useState(statusFilter);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();
  const { hasPermission, isLoading, error } = useHasPermission(user, [
    PERMISSIONS.BRANDS.VIEW,
  ]);
  if (isLoading) {
    return <BrandSkeleton />;
  }
  if (error) {
    return (
      <ErrorPermissions
        onRetry={() => router.refresh()}
        onGoHome={() => router.push("/admin/dashboard")}
        error={error}
      />
    );
  }
  if (!hasPermission.CATEGORY_VIEW) {
    return <AccessDenied onGoBack={() => router.back()} />;
  }
  const pagination = brandsData.pagination;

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
  }, [debouncedSearch, search]);

  // Handle filter changes
  const handleStatusChange = (value: string) => {
    setStatus(value);
    updateQuery("status", value);
  };

  // Action handlers
  const handleAddBrand = () => {
    router.refresh();
    setIsAddBrandDialogOpen(false);
    toast.success("Brand created successfully");
  };

  const handleEditBrand = () => {
    router.refresh();
    setEditBrand(null);
    toast.success("Brand updated successfully");
  };

  const handleDeleteBrand = async (brandId: string) => {
    try {
      await deleteBrand(brandId);
      router.refresh();
      setDeleteBrandItem(null);
      toast.success("Brand deleted successfully");
    } catch (error) {
      console.error("Error deleting brand:", error);
      toast.error("Failed to delete brand");
    }
  };

  const handleToggleStatus = async (brand: Brand) => {
    try {
      const newStatus = brand.status === "active" ? "inactive" : "active";
      await updateBrand(brand._id, { status: newStatus });
      router.refresh();
      toast.success(
        `Brand ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully`
      );
    } catch (error) {
      console.error("Error toggling brand status:", error);
      toast.error("Failed to toggle brand status");
    }
  };

  return (
    <div className="container mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Brand Management
            </h1>
            <p className="text-muted-foreground">
              Manage your brand portfolio and organize your products
              effectively.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end">
          <Button
            onClick={() => setIsAddBrandDialogOpen(true)}
            className="cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Brand
          </Button>
        </div>

        {/* Stats Cards */}
        <Suspense fallback={<StatsCardsSkeleton />}>
          <BrandsSummaryCard brandsSummaryResponse={brandsSummaryResponse} />
        </Suspense>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search brands by name..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="max-w-sm cursor-pointer"
                  />
                </div>
                <Select value={status} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-[200px] cursor-pointer">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="cursor-pointer">
                      All Status
                    </SelectItem>
                    <SelectItem value="active" className="cursor-pointer">
                      Active
                    </SelectItem>
                    <SelectItem value="inactive" className="cursor-pointer">
                      Inactive
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <BrandDataTable
              data={brandsData?.brands}
              onView={setViewBrand}
              onEdit={setEditBrand}
              onDelete={setDeleteBrandItem}
              onToggleStatus={handleToggleStatus}
              loading={isPending}
            />
            <Pagination
              pagination={pagination}
              currentPage={pagination.page}
              updateQuery={updateQuery}
            />
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <AddBrandDialog
        open={isAddBrandDialogOpen}
        onOpenChange={setIsAddBrandDialogOpen}
        onSubmit={handleAddBrand}
      />
      <ViewBrandDialog
        brand={viewBrand}
        open={!!viewBrand}
        onOpenChange={(open) => !open && setViewBrand(null)}
      />
      <EditBrandDialog
        brand={editBrand}
        open={!!editBrand}
        onOpenChange={(open) => !open && setEditBrand(null)}
        onSubmit={handleEditBrand}
      />
      <DeleteConfirmDialog
        item={
          deleteBrandItem
            ? {
                _id: deleteBrandItem._id,
                title: deleteBrandItem.title,
                slug: deleteBrandItem.title.toLowerCase().replace(/\s+/g, "-"),
                short_description: undefined,
                description: deleteBrandItem.description,
                image_url: deleteBrandItem.image,
                createdAt: deleteBrandItem.created_at,
                updatedAt: deleteBrandItem.updated_at,
              }
            : null
        }
        itemType="brand"
        open={!!deleteBrandItem}
        onOpenChange={(open) => !open && setDeleteBrandItem(null)}
        onConfirm={() =>
          deleteBrandItem && handleDeleteBrand(deleteBrandItem._id)
        }
      />
    </div>
  );
}
