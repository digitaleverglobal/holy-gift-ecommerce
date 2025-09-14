import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { StockAdjustmentDataTable } from "@/features/admin/stock-adjustment/components/StockAdjustmentDataTable";
import StockAdjustmentDataTableSkeleton from "@/features/admin/stock-adjustment/components/StockAdjustmentDataTableSkeleton";
import getStock from "@/features/admin/stock-adjustment/lib/getStockAdjustment";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },
  ];
  const params = await searchParams;

  const stockAdjustments = await getStock({
    page: params.page && params.page !== "undefined" ? Number(params.page) : 1,
    limit:
      params.limit && params.limit !== "undefined" ? Number(params.limit) : 10,
    start_date:
      params.start_date && params.start_date !== "undefined"
        ? String(params.start_date)
        : undefined,
    end_date:
      params.end_date && params.end_date !== "undefined"
        ? String(params.end_date)
        : undefined,
    type:
      params.type && params.type !== "undefined"
        ? String(params.type)
        : undefined,
  });
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session.user}
        permissionCode={PERMISSIONS.STOCK_ADJUSTMENT.VIEW}
        loader={<StockAdjustmentDataTableSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <StockAdjustmentDataTable
          data={stockAdjustments?.data.adjustments}
          total={stockAdjustments.data.pagination?.total || 0}
          page={stockAdjustments.data.pagination?.page || 0}
          limit={stockAdjustments.data.pagination?.limit || 0}
          totalPages={stockAdjustments.data.pagination?.totalPages || 0}
        />
      </AccessWrapper>
    </>
  );
};

export default page;
