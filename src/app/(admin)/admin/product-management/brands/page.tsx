import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import BrandSkeleton from "@/features/admin/brands/components/BrandSkeleton";
import { BrandsPage } from "@/features/admin/brands/components/BrandsPage";
import {
  getBrands,
  getBrandsSummary,
} from "@/features/admin/brands/lib/api/getBrandsServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const brandsSummaryResponse = getBrandsSummary();

  const brandsResponse = await getBrands({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    search: params.search as string,
    status: params.status as string,
  });
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "Brands", href: "/admin/product-management/brands" },
  ];
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.BRANDS.VIEW}>
      <Breadcrumbs items={breadcrumbsItems} />
      <BrandsPage
        brandsData={brandsResponse.data!!}
        brandsSummaryResponse={brandsSummaryResponse}
        user={session?.user}
      />
    </StrictUserPermissionsWrapper>
  );
}
