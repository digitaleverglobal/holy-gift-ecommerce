"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  Package,
  TrendingUp,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddBrandDialog } from "./AddBrandDialog";
import { ViewBrandDialog } from "./ViewBrandDialog";
import { EditBrandDialog } from "./EditBrandDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { BrandDataTable } from "./BrandDataTable";
import { toast } from "sonner";
import {
  Brand,
  deleteBrand,
  getBrands,
  getBrandsSummary,
  updateBrand,
} from "../lib/api/brandService";
import { useDebounce } from "@/hook/useDebounce";
import { PageHeaderSkeleton } from "../../expenses/expense/components/skeletons/PageHeaderSkeleton";
import { StatsCardsSkeleton } from "../../expenses/expense/components/skeletons/StatsCardsSkeleton";
import { DataTableSkeleton } from "../../expenses/expense/components/skeletons/DataTableSkeleton";

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [filteredBrands, setFilteredBrands] = useState<Brand[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [summaryData, setSummaryData] = useState({
    total_brands: 0,
    active_brands: 0,
    inactive_brands: 0,
    recent_brands: 0,
  });

  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewBrand, setViewBrand] = useState<Brand | null>(null);
  const [editBrand, setEditBrand] = useState<Brand | null>(null);
  const [deleteBrandItem, setDeleteBrandItem] = useState<Brand | null>(null);

  // Debounced search term
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  // Fetch data on component mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Filter brands when search or status changes
  useEffect(() => {
    fetchBrands();
  }, [debouncedSearchTerm, statusFilter]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchBrands(), fetchSummary()]);
    } catch (error) {
      console.error("Error fetching initial data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchBrands = async () => {
    try {
      setBrandsLoading(true);
      const params: any = {
        page: 1,
        limit: 100,
        sort: "created_at",
        order: "desc" as const,
      };

      if (debouncedSearchTerm) {
        params.search = debouncedSearchTerm;
      }

      if (statusFilter !== "all") {
        params.status = statusFilter;
      }

      const response = await getBrands(params);
      setBrands(response.data.brands);
      setFilteredBrands(response.data.brands);
    } catch (error) {
      console.error("Error fetching brands:", error);
      toast.error("Failed to fetch brands");
    } finally {
      setBrandsLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await getBrandsSummary();
      setSummaryData(response.data);
    } catch (error) {
      console.error("Error fetching summary:", error);
      toast.error("Failed to fetch summary data");
    }
  };

  // Handle add brand
  const handleAddBrand = async () => {
    await Promise.all([fetchBrands(), fetchSummary()]);
    setIsAddDialogOpen(false);
    toast.success("Brand created successfully");
  };

  // Handle edit brand
  const handleEditBrand = async () => {
    await Promise.all([fetchBrands(), fetchSummary()]);
    setEditBrand(null);
    toast.success("Brand updated successfully");
  };

  // Handle delete brand
  const handleDeleteBrand = async (brandId: string) => {
    try {
      await deleteBrand(brandId);
      await Promise.all([fetchBrands(), fetchSummary()]);
      setDeleteBrandItem(null);
      toast.success("Brand deleted successfully");
    } catch (error) {
      console.error("Error deleting brand:", error);
      toast.error("Failed to delete brand");
    }
  };

  // Handle toggle status
  const handleToggleStatus = async (brand: Brand) => {
    try {
      const newStatus = brand.status === "active" ? "inactive" : "active";
      await updateBrand(brand._id, { status: newStatus });
      await Promise.all([fetchBrands(), fetchSummary()]);
      toast.success(
        `Brand ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully`
      );
    } catch (error) {
      console.error("Error toggling brand status:", error);
      toast.error("Failed to update brand status");
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto">
        <div className="space-y-6">
          <PageHeaderSkeleton />
          <StatsCardsSkeleton />
          <DataTableSkeleton />
        </div>
      </div>
    );
  }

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
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Brand
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Brands
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summaryData.total_brands}
              </div>
              <p className="text-xs text-muted-foreground">All brand entries</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Brands
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {summaryData.active_brands}
              </div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Inactive Brands
              </CardTitle>
              <ToggleLeft className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {summaryData.inactive_brands}
              </div>
              <p className="text-xs text-muted-foreground">
                Currently inactive
              </p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Recent Brands
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summaryData.recent_brands}
              </div>
              <p className="text-xs text-muted-foreground">Added recently</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center space-x-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search brands by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm cursor-pointer"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px] cursor-pointer">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="cursor-pointer">
                    All Status
                  </SelectItem>
                  <SelectItem value="active" className="cursor-pointer">
                    Active Only
                  </SelectItem>
                  <SelectItem value="inactive" className="cursor-pointer">
                    Inactive Only
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <BrandDataTable
              data={filteredBrands}
              onView={setViewBrand}
              onEdit={setEditBrand}
              onDelete={setDeleteBrandItem}
              onToggleStatus={handleToggleStatus}
              loading={brandsLoading}
            />
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <AddBrandDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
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
