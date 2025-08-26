import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateStockAdjustmentPage from "@/features/admin/stock-adjustment/components/CreateStockAdjustmentPage";
import React from "react";

const page = () => {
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
  return (
    <div>
      {/* <ComingSoon feature="Purchase Inventory" /> */}
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateStockAdjustmentPage />
    </div>
  );
};

export default page;
