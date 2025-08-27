import EditProductPage from "@/features/admin/products/components/EditProductPage";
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
      <EditProductPage 
        attributes={attributes}
        attributeItems={attributeItems}
      />
    </div>
  );
};

export default page;
