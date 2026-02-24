import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { IVRConfigForm } from "@/features/admin/ivr/components/IVRConfigForm";
import { getIVRConfig } from "@/features/admin/ivr/lib/ivrService";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Settings", href: "/admin/settings/general" },
    { label: "IVR Configuration", href: "/admin/settings/ivr" },
  ];

  const config = await getIVRConfig();

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GENERAL}>
      <Breadcrumbs items={breadcrumbsItems} />
      <IVRConfigForm initialConfig={config} />
    </StrictUserPermissionsWrapper>
  );
}
