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
 * Cache active products list for 10 minutes
 * Limit to 1000 products to prevent memory issues
 */
export const getCachedProducts = unstable_cache(
  async () => {
    await connectToDatabase();
    const products = await ProductModel.find({ status: "active" })
      .select("title _id")
      .limit(1000)
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    return products.map((product: any) => ({
      label: product.title,
      value: product._id.toString(),
    }));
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
