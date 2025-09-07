import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { POSInterface } from "@/features/admin/pos/components/POSInterface";
import { getProductVariants } from "@/features/admin/pos/lib/api/getProductVariantsServer";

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
  console.log(productVariantsResponse.data);
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <Suspense fallback={<div>Loading POS...</div>}>
        <POSInterface
          variants={productVariantsResponse?.data.variants}
          pagination={productVariantsResponse?.data.pagination}
        />
      </Suspense>
      {/* <ProductVariantsPage variantsData={productVariantsResponse.data} /> */}
      {/* <pre>{JSON.stringify(productVariantsResponse, null, 2)}</pre> */}
    </>
  );
}
