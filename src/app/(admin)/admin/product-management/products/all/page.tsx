import ProductsPage from "@/features/admin/products/components/ProductsPage";
import {
  getAttributeItems,
  getAttributes,
} from "@/features/admin/attributes/lib/api/getAttributeServer";
import React from "react";

const page = async () => {
  // Fetch attributes data in the server component
  const [attributesResponse, attributeItemsResponse] = await Promise.all([
    getAttributes(),
    getAttributeItems(),
  ]);

  const attributes = attributesResponse.data.attributes || [];
  const attributeItems = attributeItemsResponse.data.attributes || [];

  return (
    <div>
      <ProductsPage 
        attributes={attributes}
        attributeItems={attributeItems}
      />
    </div>
  );
};

export default page;
