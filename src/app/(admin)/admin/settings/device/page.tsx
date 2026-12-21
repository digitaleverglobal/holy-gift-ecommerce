import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import DeviceRestrictionsPage from "@/features/admin/device-restrictions/components/DeviceRestrictionsPage";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Device Settings", href: "/admin/settings/device" },
  ];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}>
      <Breadcrumbs items={breadcrumbsItems} />
      <DeviceRestrictionsPage />
    </StrictUserPermissionsWrapper>
  );
};

export default page;
