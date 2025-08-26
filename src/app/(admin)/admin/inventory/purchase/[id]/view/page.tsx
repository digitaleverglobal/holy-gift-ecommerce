import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ViewPurchasePage from "@/features/admin/purchase/components/ViewPurchasePage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
    {
      label: "View Purchase",
      href: "/admin/inventory/purchase/[id]/view",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewPurchasePage />
    </div>
  );
};

export default page;
