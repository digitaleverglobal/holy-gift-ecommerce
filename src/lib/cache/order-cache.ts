import { unstable_cache } from "next/cache";
import { connectToDatabase } from "@/database/db";
import { AdminModel, ProductModel } from "@/database/models";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { SiteConfigModel } from "@/features/admin/content-management/schema/navbar.schema";

/**
 * Cache employees list for 5 minutes
 * Revalidate when employees are updated
 */
export const getCachedEmployees = unstable_cache(
  async () => {
    await connectToDatabase();
    const employees = await AdminModel.find({ status: { $ne: "inactive" } })
      .select("name _id")
      .lean()
      .exec();

    return employees.map((emp: any) => ({
      label: emp?.name as string,
      value: emp._id.toString(),
    }));
  },
  ["employees-list"],
  {
    revalidate: 300, // 5 minutes
    tags: ["employees"],
  }
);

/**
 * Cache active product variants list for 10 minutes
 * Limit to 1000 variants to prevent memory issues
<<<<<<< HEAD
=======
 * Includes variant attributes for rich display in filter dropdowns
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
 */
export const getCachedProducts = unstable_cache(
  async () => {
    await connectToDatabase();
    const { ProductVariantModel } = await import("@/features/admin/products/schema/productVariant.schema");

<<<<<<< HEAD
    const variants = await ProductVariantModel.find()
      .populate({
        path: "product_id",
        select: "title status",
        match: { status: "active" },
      })
      .limit(1000)
      .sort({ created_at: -1 })
      .lean()
      .exec();

    return variants
      .filter((variant: any) => variant.product_id) // Only include variants with active products
      .map((variant: any) => ({
        label: `${variant.product_id.title} - ${variant.SKU}`,
        value: variant._id.toString(),
      }));
=======
    const variants = await ProductVariantModel.aggregate([
      // Lookup active product details
      {
        $lookup: {
          from: "products",
          localField: "product_id",
          foreignField: "_id",
          as: "productData",
          pipeline: [
            { $match: { status: "active" } },
            { $project: { title: 1, status: 1 } },
          ],
        },
      },
      {
        $unwind: {
          path: "$productData",
          preserveNullAndEmptyArrays: false,
        },
      },
      // Lookup variant attributes (attribute item names only)
      {
        $lookup: {
          from: "variantattributes",
          localField: "_id",
          foreignField: "variant_id",
          as: "variantAttributes",
          pipeline: [
            {
              $lookup: {
                from: "attributeitems",
                localField: "attribute_item_id",
                foreignField: "_id",
                as: "attributeItem",
              },
            },
            {
              $unwind: {
                path: "$attributeItem",
                preserveNullAndEmptyArrays: true,
              },
            },
            { $project: { _id: 1, item_name: "$attributeItem.item_name" } },
          ],
        },
      },
      { $sort: { created_at: -1 } },
      { $limit: 1000 },
    ]);

    return variants.map((variant: any) => ({
      label: `${variant.productData.title} - ${variant.SKU}`,
      value: variant._id.toString(),
      sku: variant.SKU as string,
      stock: variant.stock as number,
      attributes: (variant.variantAttributes as any[])
        .map((a) => a.item_name as string)
        .filter(Boolean),
    }));
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
  },
  ["products-list"],
  {
    revalidate: 600, // 10 minutes
    tags: ["products"],
  }
);

/**
 * Cache order tags for 10 minutes
 */
export const getCachedOrderTags = unstable_cache(
  async () => {
    await connectToDatabase();
    const tags = await OrderTagModel.find().select("name _id").lean().exec();

    return tags.map((tag: any) => ({
      label: tag.name,
      value: tag._id.toString(),
    }));
  },
  ["order-tags"],
  {
    revalidate: 600, // 10 minutes
    tags: ["order-tags"],
  }
);

/**
 * Cache order sources for 10 minutes
 */
export const getCachedOrderSources = unstable_cache(
  async () => {
    await connectToDatabase();
    const sources = await OrderSourceModel.find()
      .select("name _id")
      .lean()
      .exec();

    return sources.map((source: any) => ({
      label: source.name,
      value: source._id.toString(),
    }));
  },
  ["order-sources"],
  {
    revalidate: 600, // 10 minutes
    tags: ["order-sources"],
  }
);

/**
 * Cache site config for 5 minutes
 */
export const getCachedSiteConfig = unstable_cache(
  async () => {
    await connectToDatabase();
    const config = await SiteConfigModel.findOne().lean().exec();
    return config;
  },
  ["site-config"],
  {
    revalidate: 300, // 5 minutes
    tags: ["site-config"],
  }
);
