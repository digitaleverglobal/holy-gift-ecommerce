import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ProductViewPage from "@/features/admin/products/components/ProductViewPage";
import React from "react";

const page = () => {
  return (
    <div>
      <AccessWrapperNew permissionCode={PERMISSIONS.PRODUCT.VIEW}>
        <ProductViewPage />
      </AccessWrapperNew>
    </div>
  );
};

export default page;
