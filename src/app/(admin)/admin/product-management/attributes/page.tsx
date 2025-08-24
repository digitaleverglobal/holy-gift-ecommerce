import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AttributesPage from "@/features/admin/attributes/components/AttributesPage";
import {
  getAttributeItems,
  getAttributes,
} from "@/features/admin/attributes/lib/api/getAttributeServer";
import React from "react";

const page = async () => {
  const attributesResponse = getAttributes();
  const attributeItemsResponse = getAttributeItems();
  const [attributes, attributeItems] = await Promise.all([
    attributesResponse,
    attributeItemsResponse,
  ]);
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "Attributes", href: "/admin/product-management/attributes" },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <AttributesPage
        attributesData={attributes.data.attributes}
        attributeItemsData={attributeItems.data.attributes}
      />
    </>
  );
};

export default page;
