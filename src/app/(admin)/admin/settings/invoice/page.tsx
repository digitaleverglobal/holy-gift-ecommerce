import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import InvoiceSettings from "@/features/admin/invoice/components/InvoiceSettings";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Invoice Settings",
      href: "/admin/settings/invoice",
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <InvoiceSettings />
    </>
  );
};

export default page;
