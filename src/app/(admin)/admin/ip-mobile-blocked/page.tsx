import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import IPMobileBlockedManager from "../../../../features/admin/ip-mobile-blocked/components/IPMobileBlockedManager";
import { getServerAuthSession } from "@/lib/authOptions";
import { getAllBlockedEntries } from "@/features/admin/ip-mobile-blocked/lib/blockedEntryApiServer";
import { getAllOfficeIps } from "@/features/admin/ip-mobile-blocked/lib/officeIpApiServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import type { OfficeIpApiResponse } from "@/features/admin/ip-mobile-blocked/types/officeIpTypes";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

export default async function IPMobileBlockedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerAuthSession();
  const params = await searchParams;

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  let initialData = null;
  let initialOfficeIpData: OfficeIpApiResponse | null = null;

  try {
    // Fetch blocked entries data
    const response = await getAllBlockedEntries({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      search: params.search as string,
      type: params.type as "ip" | "mobile",
      sortBy: (params.sortBy as "createdAt" | "type" | "value") || "createdAt",
      sortOrder: (params.sortOrder as "asc" | "desc") || "desc",
    });

    if (response.success) {
      initialData = response;
    }
  } catch (error) {
    console.error("Error fetching blocked entries:", error);
    // Initialize with empty data structure if server fetch fails
    initialData = {
      success: false,
      data: [],
      pagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        limit: 10,
      },
    };
  }

  try {
    // Fetch office IP data with URL parameters
    const officeIpResponse = await getAllOfficeIps({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      search: params.search as string,
      is_active: params.is_active ? params.is_active === "true" : undefined,
    });
    if (officeIpResponse.success) {
      initialOfficeIpData = officeIpResponse;
    } else {
      initialOfficeIpData = {
        success: false,
        message: "Failed to load office IP data",
        data: null,
      };
    }
  } catch (error) {
    console.error("Error fetching office IP data:", error);
    // Initialize with empty data structure if server fetch fails
    initialOfficeIpData = {
      success: false,
      message: "Failed to load office IP data",
      data: null,
    };
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "IP & Mobile Management", href: "/admin/ip-mobile-blocked" },
  ];

  return (
    <div className="space-y-6">
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <IPMobileBlockedManager
          initialData={initialData}
          searchParams={params}
          initialOfficeIpData={initialOfficeIpData}
        />
      </StrictUserPermissionsWrapper>
    </div>
  );
}
