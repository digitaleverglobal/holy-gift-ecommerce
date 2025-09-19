import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { HighlightProductsPage } from "@/features/admin/highlight-products/components/HighlightProductsPage";
import { getHighlightProductTypes } from "@/features/admin/highlight-products/lib/actions";
import { HighlightProductTypeSkeleton } from "@/features/admin/highlight-products/components/HighlightProductSkeleton";
import { Suspense } from "react";

export default async function Page() {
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
      <Suspense fallback={<HighlightProductTypeSkeleton />}>
        <HighlightProductsPageWrapper />
      </Suspense>
    </>
  );
}

async function HighlightProductsPageWrapper() {
  const highlightTypes = await getHighlightProductTypes();
  return <HighlightProductsPage highlightTypes={highlightTypes} />;
}
