import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { HRAttendancePage } from "@/features/admin/hr/components/HRAttendancePage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";

export const dynamic = "force-dynamic";
export default async function Page() {
  const session = await getServerAuthSession();
  if (!session?.user || !(await hasPermission(PERMISSIONS.HR.OWN_SESSION)))
    return <div className="p-4">Unauthorized</div>;
  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.HR.OWN_SESSION}>
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "My Attendance", href: "/admin/hr/my-attendance" },
        ]}
      />
      <HRAttendancePage selfOnly />
    </StrictUserPermissionsWrapper>
  );
}
