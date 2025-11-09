import ReportsSummaryPage from "@/features/admin/Reports/Summary/components/ReportSummaryPage";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { fetchReportSummaryServer } from "@/features/admin/Reports/Summary/lib/api/getReportSummaryServer";
import { redirect } from "next/navigation";
import React from "react";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

const page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  const params = await searchParams;

  // Extract search params for report data
  const orderDateFilter = params.orderDateFilter as string;
  const startDate = params.start_date as string;
  const endDate = params.end_date as string;

  // Check if we have no search params - first time visit
  const hasNoParams = !orderDateFilter && !startDate && !endDate;

  // If no params, redirect to URL with today's date parameters
  if (hasNoParams) {
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const params = new URLSearchParams();
    params.set("orderDateFilter", "created");
    params.set("start_date", startOfDay.toISOString());
    params.set("end_date", endOfDay.toISOString());

    redirect(`/admin/reports/summary?${params.toString()}`);
  }

  // Fetch initial data since we have complete filter parameters
  let initialData = undefined;
  try {
    initialData = await fetchReportSummaryServer({
      orderDateFilter,
      start_date: startDate,
      end_date: endDate,
    });
  } catch (error) {
    console.error("Error fetching initial report data:", error);
    // Don't throw error, just let component load without initial data
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Reports", href: "/admin/reports" },
    {
      label: "Summary",
      href: "/admin/reports/summary",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.OTHER_INCOMES.VIEW} // You might want to create a specific REPORTS permission
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <ReportsSummaryPage initialData={initialData} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
