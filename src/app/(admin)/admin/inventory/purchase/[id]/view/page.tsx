import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import PurchaseFormSkeleton from "@/features/admin/purchase/components/PurchaseFormSkeleton";
import ViewPurchasePage from "@/features/admin/purchase/components/ViewPurchasePage";
import { getPurchase } from "@/features/admin/purchase/lib/api/purchaseServer.api";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";
interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;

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
  const purchaseResponse = await getPurchase(id);
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  console.log(purchaseResponse);
  return (
    <>
      <AccessWrapperNew
        permissionCode={PERMISSIONS.PURCHASE.CREATE_VIEW}
        loader={<PurchaseFormSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <ViewPurchasePage purchase={purchaseResponse.data} />
      </AccessWrapperNew>
    </>
  );
}
