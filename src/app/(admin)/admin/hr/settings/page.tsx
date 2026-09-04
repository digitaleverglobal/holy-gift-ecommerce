import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { HRSettingsPage } from "@/features/admin/hr/components/HRSettingsPage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { HRSettingsModel } from "@/features/admin/hr/schema/hrSettings.schema";
import { connectToDatabase } from "@/database/db";
import { hasPermission } from "@/lib/permissions/server";

// Make this page dynamic
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await getServerAuthSession();

  if (!session?.user || !(await hasPermission(PERMISSIONS.HR.SETTINGS))) {
    return <div className="p-4">Unauthorized</div>;
  }

  // Fetch HR settings server-side
  let hrSettings = null;
  try {
    await connectToDatabase();
    hrSettings = (await HRSettingsModel.getCurrentSettings()).toObject();
  } catch (error) {
    console.error("Failed to fetch HR settings:", error);
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "HR Management", href: "/admin/hr" },
    {
      label: "HR Settings",
      href: "/admin/hr/settings",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.HR.SETTINGS}>
        <Breadcrumbs items={breadcrumbsItems} />
        <HRSettingsPage initialSettings={hrSettings} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
