import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { getPaymentHistory } from "@/features/admin/paymentHistory/lib/api/paymentHistoryServer.api";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import PurchasesPage from "@/features/admin/purchase/components/PurchasesPage";
import {
  getPurchases,
  getPurchasesSummary,
} from "@/features/admin/purchase/lib/api/purchaseServer.api";
import { getSuppliers } from "@/features/admin/suppliers/lib/api/getSupplierServer";
import { getServerAuthSession } from "@/lib/authOptions";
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
    page: Number(params.purchase_page) || 1,
    limit: Number(params.purchase_limit) || 10,
    sort: (params.purchase_sort as string) || "created_at",
    order: (params.purchase_order as "asc" | "desc") || "desc",
    search: params.purchase_search as string,
    supplier_id: params.supplier_id as string,
    // payment_status: params.payment_status as string,
    // status: params.status as string,
    start_date: params.purchase_start_date as string,
    end_date: params.purchase_end_date as string,
  });

  // Fetch suppliers for the filter dropdown
  const suppliersResponse = await getSuppliers({
    search: params.purchase_search as string,
    page: 1,
    limit: 100, // Set high limit to get all suppliers for dropdown
    sort: "name",
    order: "asc",
  });

  const paymentHistoryResponse = getPaymentHistory({
    page: Number(params.history_page) || 1,
    limit: Number(params.history_limit) || 10,
    sort: (params.history_sort as string) || "created_at",
    order: (params.history_order as "asc" | "desc") || "desc",
    search: params.history_search as string,
    start_date: params.history_start_date as string,
    end_date: params.history_end_date as string,
  });

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  console.log("Supplier::", suppliersResponse);
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.PURCHASE.CREATE_VIEW}
      >
        <PurchasesPage
          purchasesData={purchasesResponse.data}
          suppliersData={suppliersResponse.data}
          // purchaseSummaryResponse={purchaseSummaryResponse}
          paymentHistoryResponse={paymentHistoryResponse}
          user={session.user}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
