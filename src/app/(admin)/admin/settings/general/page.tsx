import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  getCachedCancelReasons,
  getCachedCustomerTags,
  getCachedOrderSources,
  getCachedOrderTags,
  getCachedTemplateSelection,
  preloadSettingsData,
} from "@/features/admin/settings/components/SettingsData";

import SettingsPage from "@/features/admin/settings/components/SettingsPage";
import SettingsPageSkeleton from "@/features/admin/settings/components/SettingsPageSkeleton";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Settings", href: "/admin/settings" },
  ];

  // Preload all data early to initiate fetching
  preloadSettingsData();

  try {
    // Fetch cached data (already initiated by preload)
    const [
      templateSelection,
      customerTags,
      orderSources,
      orderTags,
      cancelReasons,
    ] = await Promise.all([
      getCachedTemplateSelection(),
      getCachedCustomerTags(),
      getCachedOrderSources(),
      getCachedOrderTags(),
      getCachedCancelReasons(),
    ]);
    const session = await getServerAuthSession();
    if (!session?.user) {
      return <div className="p-4">Unauthorized</div>;
    }
    return (
      <>
        <AccessWrapperNew
          permissionCode={PERMISSIONS.SETTINGS.GENERAL}
          loader={<SettingsPageSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <SettingsPage
            templateSelection={templateSelection}
            customerTags={customerTags}
            orderSources={orderSources}
            orderTags={orderTags}
            cancelReasons={cancelReasons}
          />
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    return (
      <div className="container mx-auto p-6">
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="text-red-500 text-center">
          Failed to load settings data. Please check your network or API
          configuration and try again.
        </div>
      </div>
    );
  }
}
