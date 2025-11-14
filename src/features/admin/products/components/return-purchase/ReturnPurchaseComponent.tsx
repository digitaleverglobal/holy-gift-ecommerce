import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";
import ReturnPurchaseForm from "./ReturnPurchaseForm";
import { ProductVariant } from "../../types/products.types";
import { ISupplier } from "@/features/admin/supplier/types/supplier.types";
import ReturnPurchaseTable from "./ReturnPurchaseTable";

const ReturnPurchaseComponent = ({
  productVariants,
  suppliers,
}: {
  productVariants: ProductVariant[];
  suppliers: ISupplier[];
}) => {
  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Return Purchase</h1>
          <p className="text-muted-foreground">Manage your products here.</p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
          <ReturnPurchaseForm
            productVariants={productVariants}
            suppliers={suppliers}
          />
          <ReturnPurchaseTable />
        </StrictUserPermissionsWrapper>
      </div>
    </div>
  );
};

export default ReturnPurchaseComponent;
