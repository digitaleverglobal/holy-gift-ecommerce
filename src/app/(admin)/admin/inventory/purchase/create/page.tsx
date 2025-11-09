import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import PurchaseForm from "@/features/admin/purchase/components/PurchaseForm";
import PurchaseFormSkeleton from "@/features/admin/purchase/components/PurchaseFormSkeleton";
import { getSuppliers } from "@/features/admin/suppliers/lib/api/getSupplierServer";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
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
    {
      label: "Purchases",
      href: "/admin/inventory/purchase",
    },
    {
      label: "Create Purchase",
      href: "/admin/inventory/purchase/create",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.PURCHASE.CREATE_VIEW}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <PurchaseForm suppliers={suppliersResponse.data.suppliers} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
