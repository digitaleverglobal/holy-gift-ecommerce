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
  console.log("Fetched attributes:", attributes.data.attributes);
  console.log("Fetched attribute items:", attributeItems.data.attributes);
  return (
    <div>
      <AttributesPage
        attributesData={attributes.data.attributes}
        attributeItemsData={attributeItems.data.attributes}
      />
    </div>
  );
};

export default page;
