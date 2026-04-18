import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ProductViewPage from "@/features/admin/products/components/ProductViewPage";
import React from "react";

const page = () => {
  return (
    <div>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
        <ProductViewPage />
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default page;
