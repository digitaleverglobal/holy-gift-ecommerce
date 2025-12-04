import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import PurchaseFormSkeleton from "@/features/admin/purchase/components/PurchaseFormSkeleton";
import ViewStockAdjustmentPage from "@/features/admin/stock-adjustment/components/ViewStockAdjustmentPage";
import { fetchStockAdjustment } from "@/features/admin/stock-adjustment/lib/getStockAdjustment";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },
    {
      label: "View",
      href: `/admin/inventory/stock-adjustment/${id}/view`,
    },
  ];

  const adjustment = await fetchStockAdjustment(id);
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper
        permissionCode={PERMISSIONS.STOCK_ADJUSTMENT.VIEW}
        loader={<PurchaseFormSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <ViewStockAdjustmentPage adjustment={adjustment} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
