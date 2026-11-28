"use client";

import { useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2, Plus, RotateCw } from "lucide-react";
import { CustomerResponse } from "../types/customer";
import { CustomerTable } from "./customer-table";
import { CustomerAdvancedFilters } from "./customer-advanced-filters";
import { CustomerExportButton } from "./customer-export-button";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

interface CustomerPageProps {
  customersData: CustomerResponse["data"];
  customerTags: any[];
  /** Set when the customer query failed; filters stay usable so it can be narrowed. */
  loadError?: string;
}

export default function CustomerPage({
  customersData,
  customerTags,
  loadError,
}: CustomerPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isRetrying, startRetry] = useTransition();

  const { customers, pagination } = customersData;

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null | undefined) => {
      const params = new URLSearchParams(searchParams.toString());

      if (!value) {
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
          <div className="flex items-center gap-2">
            <StrictUserPermissionsWrapper permission={PERMISSIONS.CUSTOMER.EXPORT}>
              <CustomerExportButton total={loadError ? 0 : pagination.total} />
            </StrictUserPermissionsWrapper>
            <StrictUserPermissionsWrapper permission={PERMISSIONS.CUSTOMER.CREATE}>
              <Button
                onClick={() =>
                  router.push("/admin/customer-management/customers/add")
                }
              >
                <Plus className="h-4 w-4 " />
                Add Customer
              </Button>
            </StrictUserPermissionsWrapper>
          </div>
        </div>

        {/* Filters */}
        <CustomerAdvancedFilters customerTags={customerTags} />

        {loadError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Error loading customers</p>
                <p className="text-sm">{loadError}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={isRetrying}
              onClick={() => startRetry(() => router.refresh())}
            >
              {isRetrying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCw className="h-4 w-4" />
              )}
              Retry
            </Button>
          </div>
        )}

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
