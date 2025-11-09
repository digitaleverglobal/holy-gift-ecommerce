import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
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
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.STOCK_ADJUSTMENT.VIEW}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateStockAdjustmentPage />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
