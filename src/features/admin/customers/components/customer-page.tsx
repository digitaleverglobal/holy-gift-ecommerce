"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { CustomerResponse } from "../types/customer";
import { CustomerTable } from "./customer-table";
import { CustomerAdvancedFilters } from "./customer-advanced-filters";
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
        <CustomerAdvancedFilters customerTags={customerTags} />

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
