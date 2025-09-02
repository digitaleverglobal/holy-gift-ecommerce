import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import DeliveryPartnersPage from "@/features/admin/deliveryPartners/components/DeliveryPartnersPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Shipping Settings",
      href: "/admin/settings/shipping",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <DeliveryPartnersPage />
    </div>
  );
};

export default page;
