import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import {
  getCachedCancelReasons,
  getCachedCustomerTags,
  getCachedOrderSources,
  getCachedOrderTags,
  getCachedTemplateSelection,
  preloadSettingsData,
} from "@/features/admin/settings/components/SettingsData";

import SettingsPage from "@/features/admin/settings/components/SettingsPage";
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

    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        <SettingsPage
          templateSelection={templateSelection}
          customerTags={customerTags}
          orderSources={orderSources}
          orderTags={orderTags}
          cancelReasons={cancelReasons}
        />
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
