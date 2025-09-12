import ProductsPage from "@/features/admin/products/components/ProductsPage";
import {
  getAttributeItems,
  getAttributes,
} from "@/features/admin/attributes/lib/api/getAttributeServer";
import React from "react";
import { getServerAuthSession } from "@/lib/authOptions";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ProductsPageSkeleton from "@/features/admin/products/components/ProductsPageSkeleton";

const page = async () => {
  const [attributesResponse, attributeItemsResponse] = await Promise.all([
    getAttributes(),
    getAttributeItems(),
  ]);

  const attributes = attributesResponse.data.attributes || [];
  const attributeItems = attributeItemsResponse.data.attributes || [];
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Products", href: "/admin/product-management/products/all" },
  ];
  return (
    <>
      <AccessWrapper
        user={session?.user}
        permissionCode={PERMISSIONS.PRODUCT.VIEW}
        loader={<ProductsPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <ProductsPage attributes={attributes} attributeItems={attributeItems} />
      </AccessWrapper>
    </>
  );
};

export default page;
