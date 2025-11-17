import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { preloadSettingsData } from "@/features/admin/settings/components/SettingsData";

import React from "react";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Import", href: "/admin/import" },
  ];

  // Preload all data early to initiate fetching
  preloadSettingsData();

  try {
    return (
      <>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GENERAL}>
          <Breadcrumbs items={breadcrumbsItems} />
          <div className="p-6 text-center text-gray-500">
            Import functionality coming soon!
          </div>
        </StrictUserPermissionsWrapper>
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
