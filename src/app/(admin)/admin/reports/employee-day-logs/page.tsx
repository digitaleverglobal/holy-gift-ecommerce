import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ActivityLogSkeleton from "@/features/admin/EmployeeActivityLog/components/ActivityLogSkeleton";
import { EmployeeDayLogsPage } from "@/features/admin/EmployeeActivityLog/components/EmployeeDayLogsPage";
import { getEmployeeDayLogs } from "@/features/admin/EmployeeActivityLog/lib/api/getEmployeeDayLogs";
import getAdmins from "@/features/admin/employees/lib/getEmployee";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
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

    // Set default to today if no date provided
    const today = new Date();
    const startOfToday = new Date(today.setHours(0, 0, 0, 0));
    const endOfToday = new Date(today.setHours(23, 59, 59, 999));

    const dayLogsResponse = await getEmployeeDayLogs({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      sort: (params.sort as string) || "date",
      order: (params.order as "asc" | "desc") || "desc",
      admin_id: (params.admin_id as string) || undefined,
      start_date: (params.start_date as string) || startOfToday.toISOString(),
      end_date: (params.end_date as string) || endOfToday.toISOString(),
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
        href: "/admin/reports/employee-activities",
      },
      {
        label: "Day Logs",
        href: "/admin/reports/employee-day-logs",
      },
    ];

    if (!dayLogsResponse?.success || !employeesResponse?.data) {
      return (
        <>
          <Breadcrumbs items={breadcrumbsItems} />
          <div className="container mx-auto p-4">
            <div className="text-center py-8">
              <h2 className="text-xl font-semibold text-destructive">
                Error Loading Data
              </h2>
              <p className="text-muted-foreground mt-2">
                Unable to load day logs or employee data. Please try again
                later.
              </p>
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <AccessWrapperNew
          permissionCode={PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY}
          loader={<ActivityLogSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <EmployeeDayLogsPage
            dayLogsData={dayLogsResponse.data}
            employeesData={employeesResponse.data}
          />
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    console.error("Error loading employee day logs:", error);

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Reports", href: "/admin/reports" },
      {
        label: "Employee Day Logs",
        href: "/admin/reports/employee-day-logs",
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
