import { Metadata } from "next";
import EmailSettingsPage from "@/features/admin/smtp/components/EmailSettingsPage";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export const metadata: Metadata = {
  title: "Email Settings | Admin Dashboard",
  description: "Configure email and SMTP settings",
};

export default function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Email Settings", href: "/admin/settings/email" },
  ];
  return (
    <div>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.EMAIL}>
        <Breadcrumbs items={breadcrumbsItems} />
        <EmailSettingsPage />
      </StrictUserPermissionsWrapper>
    </div>
  );
}
