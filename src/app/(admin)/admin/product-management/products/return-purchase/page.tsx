import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/database/models";
import ReturnPurchaseComponent from "@/features/admin/products/components/return-purchase/ReturnPurchaseComponent";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import React from "react";

const ReturnPurchase = async () => {
  await connectToDatabase();

  // Option A: Use .lean() for better performance
  //   const getSuppliers = await SupplierModel.find({}).lean();
  //   const getAllProducts = await ProductModel.find({}).lean();

  // Option B: Convert to plain objects manually
  const getSuppliers = (await SupplierModel.find({})).map((doc) =>
    doc.toObject()
  );
  const getAllProducts = (await ProductModel.find({})).map((doc) =>
    doc.toObject()
  );

  console.log(getSuppliers, getAllProducts.length);

  return (
    <ReturnPurchaseComponent
      products={getAllProducts}
      suppliers={getSuppliers}
    />
  );
};

export default ReturnPurchase;
