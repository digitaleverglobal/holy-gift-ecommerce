import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import PurchasesPage from "@/features/admin/purchase/components/PurchasesPage";
import {
  getPurchases,
  getPurchasesSummary,
} from "@/features/admin/purchase/lib/api/purchaseServer.api";
import { getSuppliers } from "@/features/admin/suppliers/lib/api/getSupplierServer";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  // Fetch purchase summary
  const purchaseSummaryResponse = getPurchasesSummary();

  // Fetch purchases with pagination and filters
  const purchasesResponse = await getPurchases({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    search: params.search as string,
    supplier_id: params.supplier_id as string,
    // payment_status: params.payment_status as string,
    // status: params.status as string,
    // start_date: params.start_date as string,
    // end_date: params.end_date as string,
  });

  // Fetch suppliers for the filter dropdown
  const suppliersResponse = await getSuppliers({
    search: params.search as string,
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
  });

  console.log(suppliersResponse, purchasesResponse);
  console.log(purchaseSummaryResponse);

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <PurchasesPage
        purchasesData={purchasesResponse.data}
        suppliersData={suppliersResponse.data}
        // purchaseSummaryResponse={purchaseSummaryResponse}
      />
    </>
  );
}
