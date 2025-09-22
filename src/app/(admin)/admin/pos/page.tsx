import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { POSInterface } from "@/features/admin/pos/components/POSInterface";
import POSPageSkeleton from "@/features/admin/pos/components/POSPageSkeleton";
import { getProductVariants } from "@/features/admin/pos/lib/api/getProductVariantsServer";
import { getCurrentPOSSessionServer } from "@/features/admin/pos/lib/api/posSessionServiceServer";
import { getServerAuthSession } from "@/lib/authOptions";

import React, { Suspense } from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  // Fetch product variants with pagination and filters
  const productVariantsResponse = await getProductVariants(
    Number(params.page) || 1,
    Number(params.limit) || 50,
    (params.sort as string) || "created_at",
    (params.order as "asc" | "desc") || "desc",
    params.product_id as string,
    params.search as string
  );

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "POS",
      href: "/admin/pos",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  const posSession = await getCurrentPOSSessionServer();

  return (
    <>
      <AccessWrapper
        permissionCode={PERMISSIONS.ORDER.POS}
        user={session.user}
        loader={<div className="p-4">Loading...</div>}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <Suspense fallback={<POSPageSkeleton />}>
          <POSInterface
            variants={productVariantsResponse?.data.variants}
            pagination={productVariantsResponse?.data.pagination}
            activeSession={
              posSession.success ? posSession.data.activeSession : null
            }
          />
        </Suspense>
      </AccessWrapper>
    </>
  );
}
