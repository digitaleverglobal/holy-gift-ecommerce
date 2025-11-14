import { connectToDatabase } from "@/database/db";
import { ProductVariantModel } from "@/database/models";
import ReturnPurchaseComponent from "@/features/admin/products/components/return-purchase/ReturnPurchaseComponent";
import { ProductVariant } from "@/features/admin/products/types/products.types";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import React from "react";

const ReturnPurchase = async () => {
  await connectToDatabase();

  const getSuppliers = (await SupplierModel.find({})).map((doc) =>
    doc.toObject()
  );

  // Get product variants with populated product information
  const getAllProductVariants = (
    await ProductVariantModel.find({})
      .populate("product_id", "title images SKU status") // Only populate necessary fields
      .lean()
  ).map((variant) => ({
    ...variant,
    _id: (variant as any)._id.toString(),
    product_id: variant.product_id
      ? {
          ...variant.product_id,
          _id: (variant.product_id as any)._id.toString(),
        }
      : null,
  }));

  return (
    <ReturnPurchaseComponent
      productVariants={getAllProductVariants as ProductVariant[]} // Pass variants instead of products
      suppliers={getSuppliers}
    />
  );
};

export default ReturnPurchase;
