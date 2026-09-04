"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, ShoppingBag, TrendingUp, Star, Plus } from "lucide-react";
import { CustomerResponse } from "../types/customer";
import { CustomerTable } from "./customer-table";
import { formatCurrency } from "../utils/customer";
import { CustomerFilters } from "./customer-filter";
import { CustomerAdvancedFilters } from "./customer-advanced-filters";
import type { DateRange } from "react-day-picker";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

interface CustomerPageProps {
  customersData: CustomerResponse["data"];
  customerTags: any[];
}

export default function CustomerPage({
  customersData,
  customerTags,
}: CustomerPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { customers, pagination } = customersData;

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null | undefined) => {
      const params = new URLSearchParams(searchParams.toString());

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
        ? `/admin/customer-management/customers?${params.toString()}`
        : "/admin/customer-management/customers";

      router.push(newUrl, { scroll: false });
    },
    [searchParams, router],
  );

  // Create filters object from search params for CustomerFilters component
  const filters = {
    search: searchParams.get("search") || "",
    courierSuccessRate: searchParams.get("courier_success_rate") || "all",
    tag: searchParams.get("tag") || "all",
    district: searchParams.get("district") || "all",
    level: searchParams.get("level") || "all",
    minOrders: searchParams.get("min_orders") || "",
    maxOrders: searchParams.get("max_orders") || "",
    minOrderAmount: searchParams.get("min_order_amount") || "",
    maxOrderAmount: searchParams.get("max_order_amount") || "",
    createdDateRange: (() => {
      const startDate = searchParams.get("created_start_date");
      const endDate = searchParams.get("created_end_date");
      if (startDate && endDate) {
        return {
          from: new Date(startDate),
          to: new Date(endDate),
        };
      }
      return undefined;
    })(),
    lastOrderDateRange: (() => {
      const startDate = searchParams.get("last_order_start_date");
      const endDate = searchParams.get("last_order_end_date");
      if (startDate && endDate) {
        return {
          from: new Date(startDate),
          to: new Date(endDate),
        };
      }
      return undefined;
    })(),
  };

  // Handle filter changes from CustomerFilters component
  const handleFiltersChange = useCallback(
    (newFilters: typeof filters) => {
      // Preserve the independently managed advanced analytics query state.
      const params = new URLSearchParams(searchParams.toString());
      [
        "search",
        "courier_success_rate",
        "tag",
        "district",
        "level",
        "min_orders",
        "max_orders",
        "min_order_amount",
        "max_order_amount",
        "created_start_date",
        "created_end_date",
        "last_order_start_date",
        "last_order_end_date",
      ].forEach((key) => params.delete(key));
      params.delete("page");

      // Add simple filters
      Object.entries(newFilters).forEach(([key, value]) => {
        if (key === "createdDateRange" || key === "lastOrderDateRange") {
          // Handle date ranges separately
          return;
        }
        if (
          typeof value === "string" &&
          value &&
          value !== "all" &&
          value !== ""
        ) {
          // Convert camelCase to snake_case for API
          const apiKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
          params.set(apiKey, value);
        }
      });

      // Handle date ranges
      if (newFilters.createdDateRange?.from) {
        params.set(
          "created_start_date",
          newFilters.createdDateRange.from.toISOString(),
        );
        if (newFilters.createdDateRange.to) {
          params.set(
            "created_end_date",
            newFilters.createdDateRange.to.toISOString(),
          );
        }
      }

      if (newFilters.lastOrderDateRange?.from) {
        params.set(
          "last_order_start_date",
          newFilters.lastOrderDateRange.from.toISOString(),
        );
        if (newFilters.lastOrderDateRange.to) {
          params.set(
            "last_order_end_date",
            newFilters.lastOrderDateRange.to.toISOString(),
          );
        }
      }

      // Navigate with new filters
      const newUrl = params.toString()
        ? `/admin/customer-management/customers?${params.toString()}`
        : "/admin/customer-management/customers";

      router.push(newUrl, { scroll: false });
    },
    [router, searchParams],
  );

  const handleReset = useCallback(() => {
    router.push("/admin/customer-management/customers", { scroll: false });
  }, [router]);

  return (
    <div className="min-h-screen ">
      <div className="w-full mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Customers</h1>
            <p className="text-gray-600 ">
              Manage and analyze your customer base
            </p>
          </div>
          <StrictUserPermissionsWrapper permission={PERMISSIONS.CUSTOMER.VIEW}>
            <Button
              onClick={() =>
                router.push("/admin/customer-management/customers/add")
              }
              className=""
            >
              <Plus className="h-4 w-4 " />
              Add Customer
            </Button>
          </StrictUserPermissionsWrapper>
        </div>

        {/* Filters */}
        <CustomerFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleReset}
          customerTags={customerTags}
        />
        <CustomerAdvancedFilters />

        {/* Customer Table */}
        <CustomerTable
          customers={customers}
          pagination={pagination}
          onPageChange={updateQuery}
          customerTags={customerTags}
        />
      </div>
    </div>
  );
}
