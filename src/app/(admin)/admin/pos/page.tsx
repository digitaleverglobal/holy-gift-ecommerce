import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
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
    Number(params.limit) || 10,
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
  const invoiceSettings = await getOrCreateInvoiceSettings();
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.POS}>
        <Breadcrumbs items={breadcrumbsItems} />
        <Suspense fallback={<POSPageSkeleton />}>
          <POSInterface
            variants={productVariantsResponse?.data.variants}
            pagination={productVariantsResponse?.data.pagination}
            activeSession={
              posSession.success ? posSession.data.activeSession : null
            }
            invoiceSettings={invoiceSettings.data}
          />
        </Suspense>
      </StrictUserPermissionsWrapper>
    </>
  );
}
