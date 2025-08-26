import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import PurchaseForm from "@/features/admin/purchase/components/PurchaseForm";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
    {
      label: "Create Purchase",
      href: "/admin/inventory/purchase/create",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <PurchaseForm />
    </div>
  );
};

export default page;
