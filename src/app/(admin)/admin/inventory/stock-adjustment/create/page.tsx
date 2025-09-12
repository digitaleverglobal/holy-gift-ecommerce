import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import PurchaseFormSkeleton from "@/features/admin/purchase/components/PurchaseFormSkeleton";
import CreateStockAdjustmentPage from "@/features/admin/stock-adjustment/components/CreateStockAdjustmentPage";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },

    {
      label: "Create",
      href: "/admin/inventory/stock-adjustment/create",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session.user}
        permissionCode={PERMISSIONS.STOCK_ADJUSTMENT.VIEW}
        loader={<PurchaseFormSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateStockAdjustmentPage />
      </AccessWrapper>
    </>
  );
};

export default page;
