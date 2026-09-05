import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { HRAttendancePage } from "@/features/admin/hr/components/HRAttendancePage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";

// Make this page dynamic since it uses await searchParams
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await getServerAuthSession();

  if (!session?.user || !(await hasPermission(PERMISSIONS.HR.ATTENDANCE))) {
    return <div className="p-4">Unauthorized</div>;
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "HR Management", href: "/admin/hr" },
    {
      label: "Attendance",
      href: "/admin/hr/attendance",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.HR.ATTENDANCE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <HRAttendancePage />
      </StrictUserPermissionsWrapper>
    </>
  );
}
