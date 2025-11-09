"use server";

import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import SuppliersPage from "@/features/admin/suppliers/components/SuppliersPage";
import {
  getSuppliers,
  getSuppliersSummary,
} from "@/features/admin/suppliers/lib/api/getSupplierServer";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const suppliersSummaryResponse = getSuppliersSummary();
  const suppliersResponse = await getSuppliers({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    search: params.search as string,
    has_due: params.has_due ? Boolean(params.has_due) : undefined,
  });

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Suppliers", href: "/admin/product-management/suppliers" },
  ];
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      {" "}
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPLIER.ADD}>
        <Breadcrumbs items={breadcrumbsItems} />
        <SuppliersPage
          suppliersData={suppliersResponse.data}
          suppliersSummaryResponse={suppliersSummaryResponse}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
}
