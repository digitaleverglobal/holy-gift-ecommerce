import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ViewStockAdjustmentPage from "@/features/admin/stock-adjustment/components/ViewStockAdjustmentPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },

    {
      label: "View",
      href: "/admin/inventory/stock-adjustment/[id]/view",
    },
  ];
  return (
    <div>
      {/* <ComingSoon feature="Purchase Inventory" /> */}
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewStockAdjustmentPage />
    </div>
  );
};

export default page;
