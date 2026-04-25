import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { EmployeePerformancePage } from "@/features/admin/employee-performance/components/EmployeePerformancePage";
import { EmployeePerformanceSkeleton } from "@/features/admin/employee-performance/components/EmployeePerformanceSkeleton";
import { getEmployeePerformanceServer } from "@/features/admin/employee-performance/lib/api/getEmployeePerformanceServer";
import getAdmins from "@/features/admin/employees/lib/getEmployee";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    const params = await searchParams;
    const session = await getServerAuthSession();

    if (!session?.user) {
      return <div className="p-4">Unauthorized</div>;
    }

    // Fetch performance data and employees in parallel
    const [performanceResponse, employeesResponse] = await Promise.all([
      getEmployeePerformanceServer({
        page: Number(params.page) || 1,
        limit: Number(params.limit) || 100,
        sort: (params.sort as string) || "performancePercentage",
        order: (params.order as "asc" | "desc") || "desc",
        startDate: params.startDate as string,
        endDate: params.endDate as string,
        employeeId: params.employeeId as string,
        performanceRange: params.performanceRange as string,
      }),
      getAdmins({ role: "" }), // Initial employees data - will fetch all client-side
    ]);

    console.log("Performance Response:", performanceResponse);
    console.log("Employees Response:", employeesResponse);

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Reports", href: "/admin/reports" },
      {
        label: "Employee Performance",
        href: "/admin/reports/employee-performance",
      },
    ];

    if (!performanceResponse?.success) {
      return (
        <>
          <Breadcrumbs items={breadcrumbsItems} />
          <div className="mx-auto p-4">
            <div className="text-center py-8">
              <h2 className="text-xl font-semibold text-destructive">
                Error Loading Data
              </h2>
              <p className="text-muted-foreground mt-2">
                Unable to load employee performance data. Please try again
                later.
              </p>
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <EmployeePerformancePage
            performanceData={performanceResponse.data}
            employeesData={employeesResponse?.data?.users}
          />
        </StrictUserPermissionsWrapper>
      </>
    );
  } catch (error) {
    console.error("Error loading employee performance page:", error);

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Reports", href: "/admin/reports" },
      {
        label: "Employee Performance",
        href: "/admin/reports/employee-performance",
      },
    ];

    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="mx-auto p-4">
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
