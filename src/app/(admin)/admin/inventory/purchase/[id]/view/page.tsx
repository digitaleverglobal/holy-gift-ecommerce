import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ViewPurchasePage from "@/features/admin/purchase/components/ViewPurchasePage";
import { getPurchase } from "@/features/admin/purchase/lib/api/purchaseServer.api";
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
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewPurchasePage purchase={purchaseResponse.data} />
    </div>
  );
}
