import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { CashInHandPage } from "@/features/admin/cashbook/cash-in-hand/components/CashInHandPage";
import {
  getCashInHand,
  getCashInHandSummary,
} from "@/features/admin/cashbook/cash-in-hand/lib/api/getCashInHandServer";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const cashInHandSummaryResponse = getCashInHandSummary({
    start_date: params.start_date as string,
    end_date: params.end_date as string,
  });

  const cashInHandResponse = await getCashInHand({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    search: params.search as string,
    start_date: params.start_date as string,
    end_date: params.end_date as string,
    min_amount: Number(params.min_amount) || 0,
    max_amount: Number(params.max_amount) || undefined,
  });

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Cash In Hand",
      href: "/admin/cashbook/cash-in-hand",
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
        <CashInHandPage
          cashInHandData={cashInHandResponse.data}
          cashInHandSummaryResponse={cashInHandSummaryResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
