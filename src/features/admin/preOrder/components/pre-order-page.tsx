"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Package, Clock, Phone, Star } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { PreOrderFilters } from "./pre-order-filter";
import { PreOrderTable } from "./pre-order-table";
import type {
  PreOrder,
  PreOrderFilters as FilterType,
} from "../types/preOrder.types";
import { getPreOrdersServer } from "../lib/api/getPreOrdersServer";

interface PreOrderPageProps {
  initialData: {
    preOrders: PreOrder[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  orderSources: Array<{ _id: string; name: string }>;
  orderTags: Array<{ _id: string; name: string }>;
  admins: Array<{ _id: string; name: string }>;
}

export default function PreOrderPage({
  initialData,
  orderSources,
  orderTags,
  admins,
}: PreOrderPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(initialData);

  // Initialize filters from URL params
  const [filters, setFilters] = useState<FilterType>({
    search: searchParams.get("search") || "",
    created_from: searchParams.get("created_from") || "",
    created_to: searchParams.get("created_to") || "",
    confirmed_from: searchParams.get("confirmed_from") || "",
    confirmed_to: searchParams.get("confirmed_to") || "",
    followup_from: searchParams.get("followup_from") || "",
    followup_to: searchParams.get("followup_to") || "",
    followup_status: searchParams.get("followup_status") || "",
    is_star_lead: searchParams.get("is_star_lead") || "",
    assigned_to: searchParams.get("assigned_to") || "",
    order_source: searchParams.get("order_source") || "",
    order_tag: searchParams.get("order_tag") || "",
    min_order_count: searchParams.get("min_order_count") || "",
  });

  const fetchPreOrders = useCallback(
    async (params: any = {}) => {
      try {
        setLoading(true);
        const queryParams = {
          page: params.page || 1,
          limit: params.limit || 10,
          ...filters,
          ...params,
        };

        // Remove empty values
        Object.keys(queryParams).forEach((key) => {
          if (
            queryParams[key] === "" ||
            queryParams[key] === null ||
            queryParams[key] === undefined
          ) {
            delete queryParams[key];
          }
        });

        const response = await getPreOrdersServer(queryParams);

        if (response.status) {
          setData(response.data);
        } else {
          toast.error("Failed to fetch pre-orders");
        }
      } catch (error) {
        console.error("Error fetching pre-orders:", error);
        toast.error("Failed to fetch pre-orders");
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  // Update URL when filters change
  const updateURL = useCallback(
    (newFilters: Partial<FilterType>) => {
      const params = new URLSearchParams();

      const updatedFilters = { ...filters, ...newFilters };

      Object.entries(updatedFilters).forEach(([key, value]) => {
        if (value && value !== "") {
          params.set(key, value);
        }
      });

      const newURL = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState({}, "", newURL);
    },
    [filters]
  );

  const handleFiltersChange = useCallback(
    (newFilters: Partial<FilterType>) => {
      const updatedFilters = { ...filters, ...newFilters };
      setFilters(updatedFilters);
      updateURL(newFilters);

      // Fetch data with new filters
      fetchPreOrders({ ...newFilters, page: 1 });
    },
    [filters, updateURL, fetchPreOrders]
  );

  const handleResetFilters = useCallback(() => {
    const resetFilters: FilterType = {
      search: "",
      created_from: "",
      created_to: "",
      confirmed_from: "",
      confirmed_to: "",
      followup_from: "",
      followup_to: "",
      followup_status: "",
      is_star_lead: "",
      assigned_to: "",
      order_source: "",
      order_tag: "",
      min_order_count: "",
    };

    setFilters(resetFilters);

    // Clear URL params
    window.history.replaceState({}, "", window.location.pathname);

    // Fetch data without filters
    fetchPreOrders({ page: 1 });
  }, [fetchPreOrders]);

  const handlePageChange = useCallback(
    (key: string, value: string | null | undefined) => {
      if (key === "page" && value) {
        fetchPreOrders({ page: parseInt(value) });
      }
    },
    [fetchPreOrders]
  );

  const handleRefresh = useCallback(() => {
    fetchPreOrders({ page: data.meta.page });
  }, [fetchPreOrders, data.meta.page]);

  const handleCreatePreOrder = () => {
    router.push("/admin/pre-orders/create");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Pre-Orders</h1>
          <p className="text-muted-foreground">
            Manage and track your pre-orders
          </p>
        </div>
        <Button onClick={handleCreatePreOrder}>
          <Plus className="h-4 w-4 mr-2" />
          Create Pre-Order
        </Button>
      </div>

      {/* Filters */}
      <PreOrderFilters
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onReset={handleResetFilters}
        orderSources={orderSources}
        orderTags={orderTags}
        admins={admins}
      />

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span>Loading pre-orders...</span>
          </div>
        </div>
      )}

      {/* Table */}
      {!loading && (
        <PreOrderTable
          preOrders={data.preOrders}
          pagination={data.meta}
          onPageChange={handlePageChange}
          onRefresh={handleRefresh}
        />
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-6 bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-blue-900">
                {data.meta.total}
              </div>
              <div className="text-sm text-blue-700">Total Pre-Orders</div>
            </div>
            <div className="p-3 bg-blue-500 rounded-full">
              <Package className="h-6 w-6 text-white" />
            </div>
          </div>
        </Card>
        <Card className="p-6 bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-yellow-900">
                {
                  data.preOrders.filter((p) => p.followup_status === "pending")
                    .length
                }
              </div>
              <div className="text-sm text-yellow-700">Pending</div>
            </div>
            <div className="p-3 bg-yellow-500 rounded-full">
              <Clock className="h-6 w-6 text-white" />
            </div>
          </div>
        </Card>
        <Card className="p-6 bg-gradient-to-r from-green-50 to-green-100 border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-green-900">
                {
                  data.preOrders.filter(
                    (p) => p.followup_status === "contacted"
                  ).length
                }
              </div>
              <div className="text-sm text-green-700">Contacted</div>
            </div>
            <div className="p-3 bg-green-500 rounded-full">
              <Phone className="h-6 w-6 text-white" />
            </div>
          </div>
        </Card>
        <Card className="p-6 bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-purple-900">
                {data.preOrders.filter((p) => p.is_star_lead).length}
              </div>
              <div className="text-sm text-purple-700">Star Leads</div>
            </div>
            <div className="p-3 bg-purple-500 rounded-full">
              <Star className="h-6 w-6 text-white" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
