import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { ExpensesPage } from "@/features/admin/expenses/expense/components/ExpensesPage";
import {
  getExpensePurposes,
  getExpenses,
  getExpensesSummary,
} from "@/features/admin/expenses/lib/api/getExpenseServer";
import IncomeExpenseSkeleton from "@/features/admin/incomes/income/components/IncomeSkeleton";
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
  const expenseSummaryResponse = getExpensesSummary({
    start_date: params.start_date as string,
    end_date: params.end_date as string,
  });
  const expenseResponse = await getExpenses({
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
  const expensePurposesResponse = await getExpensePurposes({
    search: params.searchTerm as string,
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
  });
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Expenses",
      href: "/admin/cashbook/expenses",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.OTHER_EXPENSE.VIEW}>
        <Breadcrumbs items={breadcrumbsItems} />
        <ExpensesPage
          expensesData={expenseResponse.data}
          expensePurposesData={expensePurposesResponse.data}
          expenseSummaryResponse={expenseSummaryResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
