import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import EditPurchasePage from "@/features/admin/purchase/components/EditPurchasePage";
import PurchaseFormSkeleton from "@/features/admin/purchase/components/PurchaseFormSkeleton";
import { getPurchase } from "@/features/admin/purchase/lib/api/purchaseServer.api";
import { getSuppliers } from "@/features/admin/suppliers/lib/api/getSupplierServer";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const suppliersResponse = await getSuppliers();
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
  const purchaseResponse = await getPurchase(id);
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.PURCHASE.EDIT}>
        <Breadcrumbs items={breadcrumbsItems} />
        <EditPurchasePage
          purchase={purchaseResponse.data}
          suppliers={suppliersResponse.data.suppliers}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
