import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import PurchasesPage from "@/features/admin/purchase/components/PurchasesPage";
import { StockAdjustmentDataTable } from "@/features/admin/stock-adjustment/components/StockAdjustmentDataTable";
import { mockStockAdjustments } from "@/features/admin/stock-adjustment/mock-data/mockStockData";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Stock Adjustments",
      href: "/admin/inventory/stock-adjustment",
    },
  ];
  return (
    <div>
      {/* <ComingSoon feature="Purchase Inventory" /> */}
      <Breadcrumbs items={breadcrumbsItems} />
      <StockAdjustmentDataTable data={mockStockAdjustments} />
    </div>
  );
};

export default page;
