import AddProductPage from "@/features/admin/products/components/AddProductPage";
import {
  getAttributeItems,
  getAttributes,
} from "@/features/admin/attributes/lib/api/getAttributeServer";
import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getServerAuthSession } from "@/lib/authOptions";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const page = async () => {
  // Fetch attributes data in the server component
  const [attributesResponse, attributeItemsResponse] = await Promise.all([
    getAttributes(),
    getAttributeItems(),
  ]);

  const attributes = attributesResponse.data.attributes || [];
  const attributeItems = attributeItemsResponse.data.attributes || [];
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Product Add", href: "/admin/product-management/products/add" },
  ];
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session?.user}
        permissionCode={PERMISSIONS.PRODUCT.VIEW}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <AddProductPage
          attributes={attributes}
          attributeItems={attributeItems}
        />
      </AccessWrapper>
    </>
  );
};

export default page;
