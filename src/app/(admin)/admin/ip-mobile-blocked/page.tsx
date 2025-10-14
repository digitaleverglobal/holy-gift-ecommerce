import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import IPMobileBlockedManager from "../../../../features/admin/ip-mobile-blocked/components/IPMobileBlockedManager";
import { getServerAuthSession } from "@/lib/authOptions";
import { getAllBlockedEntries } from "@/features/admin/ip-mobile-blocked/lib/blockedEntryApiServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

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

  try {
    const response = await getAllBlockedEntries({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      search: params.search as string,
      type: params.type as "ip" | "mobile",
      sortBy: (params.sortBy as "createdAt" | "type" | "value") || "createdAt",
      sortOrder: (params.sortOrder as "asc" | "desc") || "desc",
    });

    console.log("Server fetch response:", response);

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

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "IP & Mobile Blocked", href: "/admin/ip-mobile-blocked" },
  ];

  return (
    <div className="space-y-6">
      <AccessWrapperNew
        permissionCode={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}
        loader={<div>Loading...</div>}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <IPMobileBlockedManager
          initialData={initialData}
          searchParams={params}
        />
      </AccessWrapperNew>
    </div>
  );
}
