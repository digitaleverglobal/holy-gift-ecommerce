import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/database/models";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ManufactureComponent from "@/features/admin/products/components/manufacture/ManufactureComponent";
import React from "react";

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  {
    label: "Manufacture",
    href: "/admin/product-management/products/manufacture",
  },
];

const ManufacturePage = async () => {
  await connectToDatabase();

  // Parallel data fetching
  const [getRawMaterials, getFinalProducts] = await Promise.all([
    ProductModel.find({ type: "raw-material" }).lean().exec(),
    ProductModel.find({ type: { $ne: "raw-material" } })
      .lean()
      .exec(),
  ]);

  const rawMaterials = JSON.parse(JSON.stringify(getRawMaterials));
  const finalProducts = JSON.parse(JSON.stringify(getFinalProducts));
  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
      <Breadcrumbs items={breadcrumbsItems} />
      <ManufactureComponent
        finalProducts={finalProducts}
        rawMaterials={rawMaterials}
      />
    </StrictUserPermissionsWrapper>
  );
};

export default ManufacturePage;
