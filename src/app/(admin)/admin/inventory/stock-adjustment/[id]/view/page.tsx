import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ViewStockAdjustmentPage from "@/features/admin/stock-adjustment/components/ViewStockAdjustmentPage";
import { fetchStockAdjustment } from "@/features/admin/stock-adjustment/lib/getStockAdjustment";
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
  console.log(adjustment, "adjustment");
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewStockAdjustmentPage adjustment={adjustment} />
    </div>
  );
}
