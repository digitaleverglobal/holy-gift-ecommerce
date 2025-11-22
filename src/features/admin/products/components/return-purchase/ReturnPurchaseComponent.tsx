// features/admin/products/components/return-purchase/ReturnPurchaseComponent.tsx
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";
import ReturnPurchaseForm from "./ReturnPurchaseForm";
import { ProductVariant } from "../../types/products.types";
import { ISupplier } from "@/features/admin/supplier/types/supplier.types";
import ReturnPurchaseTable, { IReturnPurchase } from "./ReturnPurchaseTable";

const ReturnPurchaseComponent = ({
  productVariants,
  suppliers,
  returnPurchaseData,
  totalRecords,
  currentPage,
}: {
  productVariants: ProductVariant[];
  suppliers: ISupplier[];
  returnPurchaseData: IReturnPurchase[];
  totalRecords: number;
  currentPage: number;
}) => {
  return (
    <div className=" mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Return Purchase
          </h1>
          <p className="text-muted-foreground">Manage return purchases here.</p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
          <ReturnPurchaseForm
            productVariants={productVariants}
            suppliers={suppliers}
          />
        </StrictUserPermissionsWrapper>
      </div>

      {/* Table */}
      <ReturnPurchaseTable
        data={returnPurchaseData as IReturnPurchase[]}
        total={totalRecords}
        page={currentPage}
      />
    </div>
  );
};

export default ReturnPurchaseComponent;
