"use client";

import React, { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Package, Clock, Phone, Star } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { PreOrderFilters } from "./pre-order-filter";
import { PreOrderTable } from "./pre-order-table";
import type {
  PreOrder,
  PreOrderFilters as FilterType,
} from "../types/preOrder.types";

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

  // Create filters object from URL params for PreOrderFilters component
  const filters = {
    search: searchParams?.get("search") || "",
    created_from: searchParams?.get("created_from") || "",
    created_to: searchParams?.get("created_to") || "",
    confirmed_from: searchParams?.get("confirmed_from") || "",
    confirmed_to: searchParams?.get("confirmed_to") || "",
    followup_from: searchParams?.get("followup_from") || "",
    followup_to: searchParams?.get("followup_to") || "",
    followup_status: searchParams?.get("followup_status") || "",
    is_star_lead: searchParams?.get("is_star_lead") || "",
    assigned_to: searchParams?.get("assigned_to") || "",
    order_source: searchParams?.get("order_source") || "",
    order_tag: searchParams?.get("order_tag") || "",
    min_order_count: searchParams?.get("min_order_count") || "",
  };

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null | undefined) => {
      const params = new URLSearchParams(searchParams?.toString());

      if (!value || value === null || value === undefined) {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Reset to page 1 when changing filters (except when changing page)
      if (key !== "page") {
        params.delete("page");
      }

      const newUrl = params.toString()
        ? `/admin/pre-orders?${params.toString()}`
        : "/admin/pre-orders";

      router.push(newUrl, { scroll: false });
    },
    [searchParams, router]
  );

  // Handle filter changes from PreOrderFilters component
  const handleFiltersChange = useCallback(
    (newFilters: Partial<FilterType>) => {
      const params = new URLSearchParams();

      // Add filters to params
      Object.entries(newFilters).forEach(([key, value]) => {
        if (
          typeof value === "string" &&
          value &&
          value !== "" &&
          value !== "any"
        ) {
          params.set(key, value);
        }
      });

      // Navigate with new filters
      const newUrl = params.toString()
        ? `/admin/pre-orders?${params.toString()}`
        : "/admin/pre-orders";

      router.push(newUrl, { scroll: false });
    },
    [router]
  );

  const handleResetFilters = useCallback(() => {
    router.push("/admin/pre-orders", { scroll: false });
  }, [router]);

  const handlePageChange = useCallback(
    (key: string, value: string | null | undefined) => {
      updateQuery(key, value);
    },
    [updateQuery]
  );

  const handleRefresh = useCallback(() => {
    router.refresh();
  }, [router]);

  const handleCreatePreOrder = () => {
    router.push("/admin/pre-orders/create");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Pre Orders</h1>
          <p className="text-muted-foreground">
            Manage and track your pre orders
          </p>
        </div>
        <Button onClick={handleCreatePreOrder}>
          <Plus className="h-4 w-4 " />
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

      {/* Table */}
      <PreOrderTable
        preOrders={initialData.preOrders}
        pagination={initialData.meta}
        onPageChange={handlePageChange}
        onRefresh={handleRefresh}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-6 bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-blue-900">
                {initialData.meta.total}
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
                  initialData.preOrders.filter(
                    (p) => p.followup_status === "pending"
                  ).length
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
                  initialData.preOrders.filter(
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
                {initialData.preOrders.filter((p) => p.is_star_lead).length}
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
