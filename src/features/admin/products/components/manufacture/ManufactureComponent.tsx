import { Button } from "@/components/ui/button";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { PlusIcon } from "lucide-react";
import React from "react";
import AddManufacture from "./AddManufacture";
import { Product } from "../../types/products.types";

const ManufactureComponent = ({
  finalProducts,
  rawMaterials,
}: {
  rawMaterials: Product[];
  finalProducts: Product[];
}) => {
  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground">
            Manage your product catalog and inventory
          </p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
          <AddManufacture
            finalProducts={finalProducts || []}
            rawMaterials={rawMaterials || []}
          />
        </StrictUserPermissionsWrapper>
      </div>
    </div>
  );
};

export default ManufactureComponent;
