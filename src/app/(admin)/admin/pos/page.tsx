import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getProductVariants } from "@/features/admin/pos/lib/api/getProductVariantsServer";

import React from "react";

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
      {/* <ProductVariantsPage variantsData={productVariantsResponse.data} /> */}
    </>
  );
}
