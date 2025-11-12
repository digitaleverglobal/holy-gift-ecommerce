import { Button } from "@/components/ui/button";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";
import { Product } from "../../types/products.types";
import ManufacturingTable, { IManufacture } from "./ManufacturingTable";
import ManufactureForm from "./ManufactureForm";

const ManufactureComponent = ({
  finalProducts,
  rawMaterials,
  currentPage,
  totalRecords,
  manufacturingData,
}: {
  rawMaterials: Product[];
  finalProducts: Product[];
  manufacturingData: IManufacture[]; // Replace with the actual type for manufacturingData
  totalRecords: number;
  currentPage: number;
}) => {
  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-muted-foreground">
            Manage your product catalog and inventory
          </p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
          <ManufactureForm
            finalProducts={finalProducts || []}
            rawMaterials={rawMaterials || []}
          />
        </StrictUserPermissionsWrapper>
      </div>

      <ManufacturingTable
        data={manufacturingData}
        total={totalRecords}
        page={currentPage}
        finalProducts={finalProducts || []}
        rawMaterials={rawMaterials || []}
      />
    </div>
  );
};

export default ManufactureComponent;
