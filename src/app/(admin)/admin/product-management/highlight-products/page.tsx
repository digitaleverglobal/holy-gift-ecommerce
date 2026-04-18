import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { HighlightProductsPage } from "@/features/admin/highlight-products/components/HighlightProductsPage";
import { getHighlightProductTypes } from "@/features/admin/highlight-products/lib/actions";
import { HighlightProductTypeSkeleton } from "@/features/admin/highlight-products/components/HighlightProductSkeleton";
import { Suspense } from "react";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Highlight Products",
      href: "/admin/product-management/highlight-products",
    },
  ];

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.HIGHLIGHT.VIEW}>
        <Breadcrumbs items={breadcrumbsItems} />
        <Suspense fallback={<HighlightProductTypeSkeleton />}>
          <HighlightProductsPageWrapper />
        </Suspense>
      </StrictUserPermissionsWrapper>
    </>
  );
}

async function HighlightProductsPageWrapper() {
  const highlightTypes = await getHighlightProductTypes();
  return <HighlightProductsPage highlightTypes={highlightTypes} />;
}
