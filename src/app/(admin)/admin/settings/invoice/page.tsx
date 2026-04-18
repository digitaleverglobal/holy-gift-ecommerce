import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import InvoiceSettings from "@/features/admin/invoice/components/InvoiceSettings";
import InvoiceSkeleton from "@/features/admin/invoice/components/InvoiceSkeleton";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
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
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.INVOICE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <InvoiceSettings invoiceSettings={invoiceSettings.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
