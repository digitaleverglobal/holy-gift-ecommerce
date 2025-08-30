import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditPurchasePage from "@/features/admin/purchase/components/EditPurchasePage";
import { getPurchase } from "@/features/admin/purchase/lib/api/purchaseServer.api";
import { getSuppliers } from "@/features/admin/suppliers/lib/api/getSupplierServer";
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
  console.log("purchaseResponse:", purchaseResponse);
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <EditPurchasePage
        purchase={purchaseResponse.data}
        suppliers={suppliersResponse.data.suppliers}
      />
    </div>
  );
}
