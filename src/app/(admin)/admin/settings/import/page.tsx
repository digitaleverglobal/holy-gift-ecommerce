import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { ImportPage } from "@/features/admin/import/components/ImportPage";

import React from "react";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Import", href: "/admin/settings/import" },
  ];

  try {
    return (
      <>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GENERAL}>
          <Breadcrumbs items={breadcrumbsItems} />
          <ImportPage />
        </StrictUserPermissionsWrapper>
      </>
    );
  } catch (error) {
    return (
      <div className="container mx-auto p-6">
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="text-red-500 text-center">
          Failed to load import functionality. Please check your network or API
          configuration and try again.
        </div>
      </div>
    );
  }
}
