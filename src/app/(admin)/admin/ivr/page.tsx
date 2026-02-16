import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { IVRDashboard } from "@/features/admin/ivr/components/IVRDashboard";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "IVR Dashboard", href: "/admin/ivr" },
  ];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GENERAL}>
      <Breadcrumbs items={breadcrumbsItems} />
      <IVRDashboard />
    </StrictUserPermissionsWrapper>
  );
}
