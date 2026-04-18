import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import SiteConfigForm from "@/features/admin/SiteSettings/components/SiteSettingsPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Site Settings", href: "/admin/settings/site" },
  ];
  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.SITE}>
      <div>
        <Breadcrumbs items={breadcrumbsItems} />
        <SiteConfigForm />
      </div>
    </StrictUserPermissionsWrapper>
  );
};

export default page;
