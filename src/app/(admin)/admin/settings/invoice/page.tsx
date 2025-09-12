import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import InvoiceSettings from "@/features/admin/invoice/components/InvoiceSettings";
import InvoiceSkeleton from "@/features/admin/invoice/components/InvoiceSkeleton";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        permissionCode={PERMISSIONS.SETTINGS.INVOICE}
        user={session.user}
        loader={<InvoiceSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <InvoiceSettings invoiceSettings={invoiceSettings.data} />
      </AccessWrapper>
    </>
  );
};

export default page;
