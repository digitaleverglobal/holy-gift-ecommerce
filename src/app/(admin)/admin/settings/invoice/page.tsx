import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import InvoiceSettings from "@/features/admin/invoice/components/InvoiceSettings";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Invoice Settings",
      href: "/admin/settings/invoice",
    },
  ];
  const invoiceSettings = await getOrCreateInvoiceSettings();
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <InvoiceSettings invoiceSettings={invoiceSettings.data} />
    </>
  );
};

export default page;
