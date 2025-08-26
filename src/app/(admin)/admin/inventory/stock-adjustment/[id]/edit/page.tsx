import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateStockAdjustmentPage from "@/features/admin/stock-adjustment/components/CreateStockAdjustmentPage";
import EditStockAdjustmentPage from "@/features/admin/stock-adjustment/components/EditStockAdjustmentPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },

    {
      label: "Edit",
      href: "/admin/inventory/stock-adjustment/[id]/edit",
    },
  ];
  return (
    <div>
      {/* <ComingSoon feature="Purchase Inventory" /> */}
      <Breadcrumbs items={breadcrumbsItems} />
      <EditStockAdjustmentPage />
    </div>
  );
};

export default page;
