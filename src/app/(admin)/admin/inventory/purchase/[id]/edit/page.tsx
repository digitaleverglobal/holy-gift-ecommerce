import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditPurchasePage from "@/features/admin/purchase/components/EditPurchasePage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
    {
      label: "Edit Purchase",
      href: "/admin/inventory/purchase/[id]/edit",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <EditPurchasePage />
    </div>
  );
};

export default page;
