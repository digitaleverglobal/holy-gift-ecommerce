import { Button } from "@/components/ui/button";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";
import { Product, IProductVariant } from "../../types/products.types";
import ManufacturingTable, { IManufacture } from "./ManufacturingTable";
import ManufactureForm from "./ManufactureForm";

const ManufactureComponent = ({
  finalProductVariants,
  rawMaterialVariants,
  currentPage,
  totalRecords,
  manufacturingData,
}: {
  rawMaterialVariants: IProductVariant[];
  finalProductVariants: IProductVariant[];
  manufacturingData: IManufacture[]; // Replace with the actual type for manufacturingData
  totalRecords: number;
  currentPage: number;
}) => {
  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Manufacture</h1>
          <p className="text-muted-foreground">
            Manage your manufacturing processes here.
          </p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
          <ManufactureForm
            finalProductVariants={finalProductVariants || []}
            rawMaterialVariants={rawMaterialVariants || []}
          />
        </StrictUserPermissionsWrapper>
      </div>

      <ManufacturingTable
        data={manufacturingData}
        total={totalRecords}
        page={currentPage}
        finalProductVariants={finalProductVariants || []}
        rawMaterialVariants={rawMaterialVariants || []}
      />
    </div>
  );
};

export default ManufactureComponent;
