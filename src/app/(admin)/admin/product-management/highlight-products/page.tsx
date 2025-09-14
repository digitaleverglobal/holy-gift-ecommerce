import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { HighlightProductsPage } from "@/features/admin/highlight-products/components/HighlightProductsPage";
import { getHighlightProductTypes } from "@/features/admin/highlight-products/lib/actions";
import React from "react";

export default async function Page() {
  const highlightTypes = await getHighlightProductTypes();

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Product Management", href: "/admin/product-management" },
    {
      label: "Highlight Products",
      href: "/admin/product-management/highlight-products",
    },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <HighlightProductsPage highlightTypes={highlightTypes} />
    </>
  );
}
