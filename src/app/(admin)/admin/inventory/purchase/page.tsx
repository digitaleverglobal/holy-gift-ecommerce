import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ComingSoon from "@/components/Shared/ComingSoon";
import PurchasesPage from "@/features/admin/purchase/components/PurchasesPage";
import Link from "next/link";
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
      {/* <ComingSoon feature="Purchase Inventory" /> */}
      <Breadcrumbs items={breadcrumbsItems} />
      <PurchasesPage />
    </div>
  );
};

export default page;
