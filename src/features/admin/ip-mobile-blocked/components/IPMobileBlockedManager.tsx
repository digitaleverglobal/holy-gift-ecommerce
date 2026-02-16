"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RefreshCw, Plus } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BlockedEntryTable from "./BlockedEntryTable";
import AddBlockedEntryDialog from "./AddBlockedEntryDialog";
import OfficeIpTable from "./OfficeIpTable";
import OfficeIpCreateDialog from "./OfficeIpCreateDialog";
import MobileLoginControl from "./MobileLoginControl";
import { blockedEntryApi } from "../lib/blockedEntryApi";
import {
  BlockedEntryTableData,
  BlockedEntryFilters,
  BlockedEntryResponse,
} from "../types/blockedEntryTypes";
import type { OfficeIpApiResponse } from "../types/officeIpTypes";
import type { SystemSettingsData, RoleData } from "../types/systemSettingsTypes";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

const DEFAULT_FILTERS: BlockedEntryFilters = {
  page: 1,
  limit: 10,
  sortBy: "createdAt",
  sortOrder: "desc",
};

interface IPMobileBlockedManagerProps {
  initialData?: BlockedEntryResponse | null;
  searchParams?: Record<string, string | string[] | undefined>;
  initialOfficeIpData?: OfficeIpApiResponse | null;
  initialSystemSettings?: SystemSettingsData | null;
  initialRoles?: RoleData[];
}

export default function IPMobileBlockedManager({
  initialData,
  searchParams: serverSearchParams,
  initialOfficeIpData,
  initialSystemSettings,
  initialRoles,
}: IPMobileBlockedManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab state - get from URL or default to 'office-ip'
  const [activeTab, setActiveTab] = useState(
    (searchParams.get("tab") as "blocked" | "office-ip" | "login-control") || "office-ip"
  );

  // Dialog states
  const [officeIpCreateDialogOpen, setOfficeIpCreateDialogOpen] =
    useState(false);

  // Initialize data and pagination from server response
  const [data, setData] = useState<BlockedEntryTableData[]>(
    initialData?.success && Array.isArray(initialData.data)
      ? (initialData.data as BlockedEntryTableData[])
      : []
  );
  const [loading, setLoading] = useState(!initialData);
  const [refreshing, setRefreshing] = useState(false);

  const [pagination, setPagination] = useState(
    initialData?.pagination || {
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
      limit: 10,
    }
  );

  // Create filters from current URL search params
  const getCurrentFilters = useCallback((): BlockedEntryFilters => {
    return {
      page: Number(searchParams.get("page")) || 1,
      limit: Number(searchParams.get("limit")) || 10,
      search: searchParams.get("search") || undefined,
      type: (searchParams.get("type") as "ip" | "mobile") || undefined,
      sortBy:
        (searchParams.get("sortBy") as "createdAt" | "type" | "value") ||
        "createdAt",
      sortOrder: (searchParams.get("sortOrder") as "asc" | "desc") || "desc",
    };
  }, [searchParams]);

  const [filters, setFilters] =
    useState<BlockedEntryFilters>(getCurrentFilters);

  // Initialize data and pagination when initialData is available
  useEffect(() => {
    if (initialData?.success && Array.isArray(initialData.data)) {
      setData(initialData.data as BlockedEntryTableData[]);
      if (initialData.pagination) {
        setPagination(initialData.pagination);
      }
      setLoading(false);
    }
  }, [initialData]);

  // Update filters when URL search params change
  useEffect(() => {
    const newFilters = getCurrentFilters();
    setFilters(newFilters);
  }, [getCurrentFilters]);

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value as "blocked" | "office-ip" | "login-control");

    // Update URL with tab parameter, preserving other search params
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);

    const newUrl = `/admin/ip-mobile-blocked?${params.toString()}`;
    router.push(newUrl, { scroll: false });
  };

  // Handle filters change from table component
  const handleFiltersChange = useCallback(
    (newFilters: BlockedEntryFilters) => {
      // Update URL with all filter parameters
      const params = new URLSearchParams();

      // Preserve current tab
      params.set("tab", activeTab);

      Object.entries(newFilters).forEach(([key, value]) => {
        if (
          value !== undefined &&
          value !== null &&
          value !== "" &&
          value !== "all"
        ) {
          params.set(key, String(value));
        }
      });

      const newUrl = params.toString()
        ? `/admin/ip-mobile-blocked?${params.toString()}`
        : "/admin/ip-mobile-blocked";

      router.push(newUrl, { scroll: false });
    },
    [router, activeTab]
  );

  // Handle refresh
  const handleRefresh = () => {
    router.refresh();
  };

  // Handle add success
  const handleAddSuccess = () => {
    router.refresh();
  };

  // Handle office IP create success
  const handleOfficeIpCreateSuccess = () => {
    setOfficeIpCreateDialogOpen(false);
    router.refresh();
  };

  console.log("activeTab:", activeTab);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Office IP Management
          </h1>
          <p className="text-muted-foreground">
            Manage blocked IPs, office IP whitelist, and mobile login control for security
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
          </Button>
          <StrictUserPermissionsWrapper
            permission={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}
          >
            {activeTab === "blocked" && (
              <AddBlockedEntryDialog
                onSuccess={handleAddSuccess}
                trigger={
                  <Button className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Block IP/Mobile
                  </Button>
                }
              />
            )}
          </StrictUserPermissionsWrapper>
          <StrictUserPermissionsWrapper
            permission={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}
          >
            {activeTab === "office-ip" && (
              <Button
                onClick={() => setOfficeIpCreateDialogOpen(true)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add IP
              </Button>
            )}
          </StrictUserPermissionsWrapper>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-3 lg:w-[500px]">
          <TabsTrigger value="blocked">Block List</TabsTrigger>
          <TabsTrigger value="office-ip">Office IP Whitelist</TabsTrigger>
          <TabsTrigger value="login-control">Login Control</TabsTrigger>
        </TabsList>

        <TabsContent value="blocked" className="space-y-6">
          <BlockedEntryTable
            data={data}
            loading={loading}
            pagination={pagination}
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onRefresh={handleRefresh}
          />
        </TabsContent>

        <TabsContent value="office-ip" className="space-y-6">
          {initialOfficeIpData ? (
            <OfficeIpTable initialData={initialOfficeIpData} />
          ) : (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">
                  Loading Office IP Data
                </h3>
                <p className="text-muted-foreground">
                  Please wait while we fetch the office IP list...
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="login-control" className="space-y-6">
          <StrictUserPermissionsWrapper
            permission={PERMISSIONS.OTHERS.MOBILE_LOGIN_CONTROL}
          >
            <MobileLoginControl initialData={initialSystemSettings} initialRoles={initialRoles} />
          </StrictUserPermissionsWrapper>
        </TabsContent>
      </Tabs>

      {/* Office IP Create Dialog */}
      <OfficeIpCreateDialog
        open={officeIpCreateDialogOpen}
        onOpenChange={setOfficeIpCreateDialogOpen}
        onSuccess={handleOfficeIpCreateSuccess}
      />
    </div>
  );
}
