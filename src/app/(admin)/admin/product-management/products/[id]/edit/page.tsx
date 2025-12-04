import EditProductPage from "@/features/admin/products/components/EditProductPage";
import {
  getAttributeItems,
  getAttributes,
} from "@/features/admin/attributes/lib/api/getAttributeServer";
import React from "react";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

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
    { label: "Products", href: "/admin/product-management/products/all" },
    {
      label: "Edit Product",
      href: "/admin/product-management/products/:id/edit",
    },
  ];
  return (
    <div>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.EDIT}>
        <Breadcrumbs items={breadcrumbsItems} />
        <EditProductPage
          attributes={attributes}
          attributeItems={attributeItems}
        />
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default page;
