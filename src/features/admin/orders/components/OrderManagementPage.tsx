"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  Search,
  Package,
  TrendingUp,
  Users,
  DollarSign,
} from "lucide-react";
import { OrderManagementFilters } from "./OrderManagementFilters";
import { OrderStatusTabs } from "./OrderStatusTabs";
import { OrderDataTable } from "./OrderDataTable";
import { CourierTrackingModal } from "./CourierTrackingModal";
import {
  type OrderManagementApiResponse,
  type OrderManagementFormValues,
  type OrderManagementFilters as OrderManagementFiltersType,
} from "../types/order-management";

interface OrderManagementPageProps {
  initialData: OrderManagementApiResponse["data"];
}

export function OrderManagementPage({ initialData }: OrderManagementPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // State management with default values
  const [data, setData] = useState({
    ...{
      orders: [],
      pagination: {
        currentPage: 1,
        totalPages: 0,
        totalItems: 0,
        itemsPerPage: 20,
        hasNextPage: false,
        hasPrevPage: false,
      },
      tabCounts: {},
      filterOptions: {
        employees: [],
        orderSources: [],
        orderTags: [],
        districts: [],
        products: [],
      },
    },
    ...initialData,
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "all");
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || ""
  );
  const [courierTrackingOrderId, setCourierTrackingOrderId] = useState<
    string | null
  >(null);

  // Fetch data from API
  const fetchData = async (params: URLSearchParams) => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/orders/management?${params.toString()}`
      );
      const result = await response.json();

      if (result.success && result.data) {
        // Ensure pagination data has default values
        const newData = {
          ...result.data,
          pagination: {
            currentPage: 1,
            totalPages: 0,
            totalItems: 0,
            itemsPerPage: 20,
            hasNextPage: false,
            hasPrevPage: false,
            ...result.data.pagination,
          },
          orders: result.data.orders || [],
          tabCounts: result.data.tabCounts || {},
          filterOptions: result.data.filterOptions || {
            employees: [],
            orderSources: [],
            orderTags: [],
            districts: [],
            products: [],
          },
        };
        console.log("Setting new data:", newData);
        setData(newData);
      } else {
        console.error("API response error:", result.message || "Unknown error");
        console.error("Full result:", result);
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  // Update URL and fetch data
  const updateUrlAndFetch = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(window.location.search);

    // Update parameters
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "" || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    // Remove page when filters change
    if (!updates.page) {
      params.delete("page");
    }

    // Update URL and fetch data
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
      fetchData(params);
    });
  };

  // Handle tab change
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    updateUrlAndFetch({ tab, page: null });
  };

  // Handle filters change
  const handleFiltersChange = (filters: OrderManagementFiltersType) => {
    const updates: Record<string, string | null> = {
      // Basic filters
      employee: filters.employee || null,
      orderStatus: filters.orderStatus || null,
      orderSource: filters.orderSource || null,
      orderTag: filters.orderTag || null,
      courier: filters.courier || null,
      courierStatus: filters.courierStatus || null,
      courierSuccessRate: filters.courierSuccessRate || null,
      product: filters.product || null,
      district: filters.district || null,
      paymentStatus: filters.paymentStatus || null,
      courierCharged:
        filters.courierCharged !== undefined
          ? filters.courierCharged
            ? "true"
            : "false"
          : null,
      duplicateOrder: filters.duplicateOrder ? "true" : null,
      search: filters.search || null,

      // Date ranges
      orderCreatedStartDate: filters.orderCreatedAt?.from
        ? filters.orderCreatedAt.from.toISOString()
        : null,
      orderCreatedEndDate: filters.orderCreatedAt?.to
        ? filters.orderCreatedAt.to.toISOString()
        : null,
      courierSubmittedStartDate: filters.courierSubmittedAt?.from
        ? filters.courierSubmittedAt.from.toISOString()
        : null,
      courierSubmittedEndDate: filters.courierSubmittedAt?.to
        ? filters.courierSubmittedAt.to.toISOString()
        : null,
      noteAddedStartDate: filters.noteAddedAt?.from
        ? filters.noteAddedAt.from.toISOString()
        : null,
      noteAddedEndDate: filters.noteAddedAt?.to
        ? filters.noteAddedAt.to.toISOString()
        : null,

      page: null, // Reset page when filters change
    };

    updateUrlAndFetch(updates);
  };

  // Handle search
  const handleSearch = (value: string) => {
    setSearchInput(value);
    updateUrlAndFetch({ search: value, page: null });
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    updateUrlAndFetch({ page: page.toString() });
  };

  // Handle refresh
  const handleRefresh = () => {
    const params = new URLSearchParams(window.location.search);
    fetchData(params);
  };

  // Handle courier tracking modal
  const handleCourierTrackingClick = (orderId: string) => {
    setCourierTrackingOrderId(orderId);
  };

  // Calculate summary stats
  const summaryStats = {
    totalOrders: data?.pagination?.totalItems || 0,
    totalValue: (data?.orders || []).reduce(
      (sum, order) => sum + (order?.grand_total || 0),
      0
    ),
    averageOrderValue:
      (data?.orders || []).length > 0
        ? (data?.orders || []).reduce(
            (sum, order) => sum + (order?.grand_total || 0),
            0
          ) / (data?.orders || []).length
        : 0,
    pendingOrders: data?.tabCounts?.pending || 0,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Order Management</h1>
          <p className="text-muted-foreground">
            Manage and track all your orders in one place
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>

          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>

          <Button variant="outline" size="sm">
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Import
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summaryStats.totalOrders.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Across all statuses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ৳{summaryStats.totalValue.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Revenue from all orders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Order</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ৳{Math.round(summaryStats.averageOrderValue).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Per order value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Orders
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summaryStats.pendingOrders}
            </div>
            <p className="text-xs text-muted-foreground">Awaiting processing</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Quick search by invoice ID or mobile..."
                value={searchInput}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Badge variant="secondary" className="text-xs">
              {data?.pagination?.totalItems || 0} results
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <OrderManagementFilters
        onFiltersChange={handleFiltersChange}
        filterOptions={
          data?.filterOptions || {
            employees: [],
            orderSources: [],
            orderTags: [],
            districts: [],
            products: [],
          }
        }
      />

      {/* Status Tabs */}
      <OrderStatusTabs
        activeTab={activeTab}
        onTabChange={handleTabChange}
        tabCounts={data?.tabCounts || {}}
      />

      {/* Data Table */}
      <Card>
        <CardContent className="pt-6">
          <OrderDataTable
            data={data?.orders || []}
            loading={loading || isPending}
            onCourierTrackingClick={handleCourierTrackingClick}
            pagination={
              data?.pagination || {
                currentPage: 1,
                totalPages: 0,
                totalItems: 0,
                itemsPerPage: 20,
                hasNextPage: false,
                hasPrevPage: false,
              }
            }
            onPageChange={handlePageChange}
          />
        </CardContent>
      </Card>

      {/* Courier Tracking Modal */}
      <CourierTrackingModal
        open={!!courierTrackingOrderId}
        onOpenChange={(open) => !open && setCourierTrackingOrderId(null)}
        orderId={courierTrackingOrderId}
      />
    </div>
  );
}
