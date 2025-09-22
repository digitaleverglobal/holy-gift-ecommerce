import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ActivityLogSkeleton from "@/features/admin/EmployeeActivityLog/components/ActivityLogSkeleton";
import { EmployeeActivityLogsPage } from "@/features/admin/EmployeeActivityLog/components/EmployeeActivityLogsPage";
import { getEmployeeActivityLogs } from "@/features/admin/EmployeeActivityLog/lib/api/getEmployeeActivityLogs";
import getAdmins from "@/features/admin/employees/lib/getEmployee";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

// Make this page dynamic since it uses await searchParams
export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    const params = await searchParams;

    const logsResponse = await getEmployeeActivityLogs({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      sort: (params.sort as string) || "created_at",
      order: (params.order as "asc" | "desc") || "desc",
      admin_id: params.admin_id as string,
      start_date: params.start_date as string,
      end_date: params.end_date as string,
      // search: params.search as string,
    });

    const employeesResponse = await getAdmins();
    const session = await getServerAuthSession();
    if (!session?.user) {
      return <div className="p-4">Unauthorized</div>;
    }
    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      {
        label: "Employee Activity Logs",
        href: "/admin/employee-activity-logs",
      },
    ];

    if (!logsResponse?.data || !employeesResponse?.data) {
      return (
        <>
          <Breadcrumbs items={breadcrumbsItems} />
          <div className="container mx-auto p-4">
            <div className="text-center py-8">
              <h2 className="text-xl font-semibold text-destructive">
                Error Loading Data
              </h2>
              <p className="text-muted-foreground mt-2">
                Unable to load activity logs or employee data. Please try again
                later.
              </p>
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <AccessWrapper
          user={session.user}
          permissionCode={PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY}
          loader={<ActivityLogSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <EmployeeActivityLogsPage
            logsData={logsResponse.data}
            employeesData={employeesResponse.data}
          />
        </AccessWrapper>
      </>
    );
  } catch (error) {
    console.error("Error loading employee activity logs:", error);

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      {
        label: "Employee Activity Logs",
        href: "/admin/employee-activity-logs",
      },
    ];

    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="container mx-auto p-4">
          <div className="text-center py-8">
            <h2 className="text-xl font-semibold text-destructive">
              System Error
            </h2>
            <p className="text-muted-foreground mt-2">
              An unexpected error occurred while loading the page. Please
              contact support if this persists.
            </p>
          </div>
        </div>
      </>
    );
  }
}
