import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import AttributeSkeleton from "@/features/admin/attributes/components/AttributeSkeleton";
import AttributesPage from "@/features/admin/attributes/components/AttributesPage";
import {
  getAttributeItems,
  getAttributes,
} from "@/features/admin/attributes/lib/api/getAttributeServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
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
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.ATTRIBUTE.VIEW}>
        <Breadcrumbs items={breadcrumbsItems} />
        <AttributesPage
          attributesData={attributes.data.attributes}
          attributeItemsData={attributeItems.data.attributes}
          user={session?.user}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
