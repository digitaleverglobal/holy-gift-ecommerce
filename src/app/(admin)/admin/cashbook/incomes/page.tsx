import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import IncomeExpenseSkeleton from "@/features/admin/incomes/income/components/IncomeSkeleton";
import { IncomesPage } from "@/features/admin/incomes/income/components/IncomesPage";
import {
  getIncomePurposes,
  getIncomes,
  getIncomesSummary,
} from "@/features/admin/incomes/income/lib/api/getIncomesServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const incomesSummaryResponse = getIncomesSummary({
    start_date: params.start_date as string,
    end_date: params.end_date as string,
  });

  const incomesResponse = await getIncomes({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    search: params.search as string,
    purpose: params.purpose as string,
    start_date: params.start_date as string,
    end_date: params.end_date as string,
    min_amount: Number(params.min_amount) || 0,
    max_amount: Number(params.max_amount) || undefined,
  });
  const incomePurposesResponse = await getIncomePurposes({
    search: params.searchTerm as string,
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
  });
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Incomes",
      href: "/admin/cashbook/incomes",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.OTHER_INCOMES.VIEW}>
        <Breadcrumbs items={breadcrumbsItems} />
        <IncomesPage
          incomesData={incomesResponse.data}
          incomePurposesData={incomePurposesResponse.data}
          incomesSummaryResponse={incomesSummaryResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
