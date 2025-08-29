import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import PurchasesPage from "@/features/admin/purchase/components/PurchasesPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <PurchasesPage />
    </div>
  );
};

export default page;
