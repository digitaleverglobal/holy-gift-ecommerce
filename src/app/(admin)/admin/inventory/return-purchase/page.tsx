// app/admin/product-management/products/return-purchase/page.tsx
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { ProductModel, ProductVariantModel } from "@/database/models";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ReturnPurchaseComponent from "@/features/admin/products/components/return-purchase/ReturnPurchaseComponent";
import { ReturnPurchaseModel } from "@/features/admin/purchase/schema/return-purchse-schema-and-types";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { ProductVariant } from "@/features/admin/products/types/products.types";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Return Purchase Management",
  description: "Manage return purchases and track returns to suppliers.",
};

const returnPurchaseQueryKeysName = [
  "page",
  "limit",
  "query",
  "status",
  "type",
  "from",
  "to",
];

async function fetchReturnPurchaseData(
  searchParams: Record<string, string | string[] | undefined>
) {
  try {
    await connectToDatabase();

    const page = Math.max(
      1,
      parseInt((searchParams.page as string) || "1", 10)
    );
    const limit = Math.min(
      100,
      Math.max(1, parseInt((searchParams.limit as string) || "10", 10))
    );
    const skip = (page - 1) * limit;
    const query = searchParams.query as string;
    const status = searchParams.status as string;
    const type = searchParams.type as string;

    // Build filter
    const filter: any = {};

    // Status filter
    if (status && status.toLowerCase() !== "all") {
      filter.status = { $regex: new RegExp(`^${status}$`, "i") };
    }

    // Type filter
    if (type && type.toLowerCase() !== "all") {
      filter.type = { $regex: new RegExp(`^${type}$`, "i") };
    }

    // Date range filter
    const from = searchParams.from as string;
    const to = searchParams.to as string;
    if (from || to) {
      filter.created_at = {};
      if (from) {
        filter.created_at.$gte = new Date(from);
      }
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.created_at.$lte = toDate;
      }
    }

    // Search query
    // Search query
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedQuery, "i");

      // Find matching suppliers
      const matchingSuppliers = await SupplierModel.find(
        { name: regex },
        "_id"
      ).lean();
      const supplierIds = matchingSuppliers.map((s) => s._id);

      // Find matching products
      const matchingProducts = await ProductModel.find(
        { title: regex },
        "_id"
      ).lean();
      const productIds = matchingProducts.map((p) => p._id);

      // Find matching variants
      const matchingVariants = await ProductVariantModel.find(
        { SKU: regex },
        "_id"
      ).lean();
      const variantIds = matchingVariants.map((v) => v._id);

      filter.$or = [
        { invoice_no: regex },
        { note: regex },
        { supplier_id: { $in: supplierIds } },
        { "items.product_id": { $in: productIds } },
        { "items.variant_id": { $in: variantIds } },
      ];
    }

    const [returnPurchaseData, totalCount] = await Promise.all([
      ReturnPurchaseModel.find(filter)
        .populate({
          path: "supplier_id",
          select: "name email phone address previous_due",
        })
        .populate({
          path: "items.variant_id",
          select:
            "SKU regular_price special_price stock image_url barcode unit_price product_unit",
        })
        .populate({
          path: "items.product_id",
          select: "title images slug status type category_id brand",
          populate: [
            { path: "category_id", select: "name" },
            { path: "brand", select: "name" },
          ],
        })
        .populate({
          path: "created_by",
          select: "name email",
        })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReturnPurchaseModel.countDocuments(filter),
    ]);

    return {
      data: returnPurchaseData,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  } catch (error) {
    console.error("Error in fetchReturnPurchaseData:", error);
    return {
      data: [],
      pagination: {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      },
    };
  }
}

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  {
    label: "Return Purchase",
    href: "/admin/inventory/return-purchase",
  },
];

export default async function ReturnPurchasePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connectToDatabase();
  const resolvedSearchParams = await searchParams;

  const [returnPurchaseData, suppliers, productVariants] = await Promise.all([
    fetchReturnPurchaseData(resolvedSearchParams),
    SupplierModel.find({}).lean().exec(),
    ProductVariantModel.find({})
      .populate("product_id", "title images SKU status")
      .lean()
      .exec(),
  ]);

  // Import VariantAttributeModel
  const { VariantAttributeModel } = await import("@/database/models");

  // Fetch variant attributes separately
  const variantIds = productVariants.map((v) => v._id);
  const variantAttributes = await VariantAttributeModel.find({
    variant_id: { $in: variantIds },
  })
    .populate("attribute_id", "attribute_name")
    .populate("attribute_item_id", "item_name")
    .lean()
    .exec();

  // Map attributes to variants
  const variantAttributesMap = new Map();
  variantAttributes.forEach((attr: any) => {
    const variantId = attr.variant_id.toString();
    if (!variantAttributesMap.has(variantId)) {
      variantAttributesMap.set(variantId, []);
    }
    variantAttributesMap.get(variantId).push({
      attribute_id: attr.attribute_id,
      attribute_item_id: attr.attribute_item_id,
    });
  });

  // Attach attributes to product variants
  const productVariantsWithAttributes = productVariants.map((variant: any) => ({
    ...variant,
    attributes: variantAttributesMap.get(variant._id.toString()) || [],
  }));

  const returnPurchases = JSON.parse(
    JSON.stringify(returnPurchaseData.data || [])
  );
  const suppliersList = JSON.parse(JSON.stringify(suppliers));
  const productVariantsList = JSON.parse(
    JSON.stringify(productVariantsWithAttributes)
  ) as ProductVariant[];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.PURCHASE.RETURN}>
      <Breadcrumbs items={breadcrumbsItems} />
      <ReturnPurchaseComponent
        productVariants={productVariantsList}
        suppliers={suppliersList}
        returnPurchaseData={returnPurchases}
        totalRecords={returnPurchaseData.pagination?.total || 0}
        currentPage={returnPurchaseData.pagination?.page || 1}
      />
    </StrictUserPermissionsWrapper>
  );
}
