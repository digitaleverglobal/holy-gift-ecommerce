import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import React from "react";
import ReturnCollectionManager from "@/features/admin/return-collection/components/ReturnCollectionManager";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Return Collection",
      href: "",
    },
  ];

  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.ORDER.RETURN_COLLECTION}
    >
      <div className="space-y-6">
        <Breadcrumbs items={breadcrumbsItems} />

        {/* Return Collection Manager Component */}
        <ReturnCollectionManager />
      </div>
    </StrictUserPermissionsWrapper>
  );
};

export default page;
