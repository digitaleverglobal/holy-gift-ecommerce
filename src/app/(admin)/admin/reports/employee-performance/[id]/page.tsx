import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { EmployeePerformanceDetailPage } from "@/features/admin/employee-performance/components/EmployeePerformanceDetailPage";
import { EmployeePerformanceSkeleton } from "@/features/admin/employee-performance/components/EmployeePerformanceSkeleton";
import { getEmployeePerformanceDetailServer } from "@/features/admin/employee-performance/lib/api/getEmployeePerformanceServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    const { id: employeeId } = await params;
    const queryParams = await searchParams;
    const session = await getServerAuthSession();

    if (!session?.user) {
      return <div className="p-4">Unauthorized</div>;
    }

    // Fetch employee performance detail
    const performanceDetailResponse = await getEmployeePerformanceDetailServer(
      employeeId,
      {
        startDate: queryParams.startDate as string,
        endDate: queryParams.endDate as string,
      }
    );
    console.log(performanceDetailResponse);
    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Reports", href: "/admin/reports" },
      {
        label: "Employee Performance",
        href: "/admin/reports/employee-performance",
      },
      {
        label: performanceDetailResponse.success
          ? performanceDetailResponse.data.employee.name || "Employee Detail"
          : "Employee Detail",
        href: "",
      },
    ];

    if (!performanceDetailResponse?.success) {
      return (
        <>
          <Breadcrumbs items={breadcrumbsItems} />
          <div className="mx-auto p-4">
            <div className="mb-4">
              <Link href="/admin/reports/employee-performance">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Employee Performance
                </Button>
              </Link>
            </div>
            <div className="text-center py-8">
              <h2 className="text-xl font-semibold text-destructive">
                Employee Not Found
              </h2>
              <p className="text-muted-foreground mt-2">
                {performanceDetailResponse.message ||
                  "Unable to load employee performance data."}
              </p>
            </div>
          </div>
        </>
      );
    }

    // Build return URL with current filters
    const returnParams = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value && typeof value === "string" && key !== "id") {
        returnParams.set(key, value);
      }
    });
    const returnUrl = returnParams.toString()
      ? `/admin/reports/employee-performance?${returnParams.toString()}`
      : "/admin/reports/employee-performance";

    return (
      <>
        <AccessWrapperNew
          permissionCode={PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY}
          loader={<EmployeePerformanceSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />

          {/* Back Button */}
          <div className="mb-6">
            <Link href={returnUrl}>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Employee Performance
              </Button>
            </Link>
          </div>

          {/* Employee Detail */}
          <EmployeePerformanceDetailPage
            employeeDetail={performanceDetailResponse.data}
          />
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    console.error("Error loading employee performance detail page:", error);

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Reports", href: "/admin/reports" },
      {
        label: "Employee Performance",
        href: "/admin/reports/employee-performance",
      },
      { label: "Employee Detail", href: "" },
    ];

    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="mx-auto p-4">
          <div className="mb-4">
            <Link href="/admin/reports/employee-performance">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Employee Performance
              </Button>
            </Link>
          </div>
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
