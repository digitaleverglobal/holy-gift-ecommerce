import "server-only";
import { randomUUID } from "node:crypto";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import {
  WooCommerceProductModel,
  WooCommerceVariationModel,
} from "@/features/admin/integrations/schema/channelCatalog.schema";
import { WooCommerceProductMappingModel } from "@/features/admin/integrations/schema/channelProductMapping.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { stableJsonHash } from "@/integrations/core/hash";
import { integrationLog } from "@/integrations/core/logger";
import { loadWooCredentials } from "./credentials";
import { WooCommerceClient } from "./client";
import type { WooProduct, WooVariation } from "./types";

function money(value: string | number | undefined): number | undefined {
  if (value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

async function updateAutomaticMapping(
  storeId: string,
  channelVariantId: unknown,
  sku?: string,
  globalUniqueId?: string,
) {
  const existing = await WooCommerceProductMappingModel.findOne({
    connected_store_id: storeId,
    woocommerce_variation_id: channelVariantId,
  });
  if (
    existing?.mapping_status === "mapped" &&
    existing.mapping_source === "manual"
  )
    return;

  const candidates = sku
    ? await ProductVariantModel.find({ SKU: sku.trim().toUpperCase() }).limit(2)
    : globalUniqueId
      ? await ProductVariantModel.find({
          barcode: globalUniqueId.trim(),
        }).limit(2)
      : [];
  const match = candidates.length === 1 ? candidates[0] : null;
  await WooCommerceProductMappingModel.findOneAndUpdate(
    { connected_store_id: storeId, woocommerce_variation_id: channelVariantId },
    {
      $set: {
        product_id: match?.product_id,
        product_variant_id: match?._id,
        mapping_status: match
          ? "mapped"
          : candidates.length > 1
            ? "conflict"
            : "unmapped",
        mapping_source: match ? (sku ? "sku" : "barcode") : undefined,
        external_sku: sku,
        last_synced_at: new Date(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

async function upsertVariation(input: {
  storeId: string;
  channelProductId: unknown;
  productId: number;
  variation?: WooVariation;
  simpleProduct?: WooProduct;
  generation: string;
}) {
  const source = input.variation || input.simpleProduct!;
  const externalItemKey = input.variation
    ? `variation:${input.variation.id}`
    : `product:${input.productId}`;
  const images = input.variation
    ? [input.variation.image].filter(Boolean)
    : input.simpleProduct?.images || [];
  const channelVariant = await WooCommerceVariationModel.findOneAndUpdate(
    { connected_store_id: input.storeId, external_item_key: externalItemKey },
    {
      $set: {
        woocommerce_product_id: input.channelProductId,
        platform: "woocommerce",
        external_product_id: String(input.productId),
        external_variant_id: input.variation
          ? String(input.variation.id)
          : undefined,
        external_item_key: externalItemKey,
        sku: source.sku || undefined,
        global_unique_id: input.variation?.global_unique_id || undefined,
        attributes: input.variation?.attributes || [],
        images,
        regular_price: money(source.regular_price),
        sale_price: money(source.sale_price),
        price: money(source.price),
        manage_stock: source.manage_stock,
        stock_quantity: source.stock_quantity ?? null,
        stock_status: source.stock_status,
        status: input.variation?.status || input.simpleProduct?.status,
        external_modified_gmt: source.date_modified_gmt
          ? new Date(`${source.date_modified_gmt}Z`)
          : undefined,
        raw_payload: source,
        payload_hash: stableJsonHash(source),
        sync_generation: input.generation,
        last_synced_at: new Date(),
        archived_at: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  await updateAutomaticMapping(
    input.storeId,
    channelVariant._id,
    source.sku,
    input.variation?.global_unique_id,
  );
}

async function upsertWooProduct(input: {
  client: WooCommerceClient;
  storeId: string;
  product: WooProduct;
  generation: string;
}) {
  const { product, storeId, generation, client } = input;
  const channelProduct = await WooCommerceProductModel.findOneAndUpdate(
    { connected_store_id: storeId, external_product_id: String(product.id) },
    {
      $set: {
        platform: "woocommerce",
        name: product.name,
        slug: product.slug,
        product_type: product.type,
        status: product.status,
        sku: product.sku,
        permalink: product.permalink,
        images: product.images || [],
        categories: product.categories || [],
        regular_price: money(product.regular_price),
        sale_price: money(product.sale_price),
        price: money(product.price),
        manage_stock: product.manage_stock,
        stock_quantity: product.stock_quantity ?? null,
        stock_status: product.stock_status,
        external_modified_gmt: product.date_modified_gmt
          ? new Date(`${product.date_modified_gmt}Z`)
          : undefined,
        raw_payload: product,
        payload_hash: stableJsonHash(product),
        sync_generation: generation,
        last_synced_at: new Date(),
        archived_at: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  if (product.type === "variable") {
    let variationPage = 1;
    let variationPages = 1;
    const seenKeys: string[] = [];
    do {
      const variations = await client.get<WooVariation[]>(
        `products/${product.id}/variations`,
        { page: variationPage, per_page: 100, orderby: "id", order: "asc" },
      );
      variationPages = Math.max(
        1,
        Number(variations.headers.get("x-wp-totalpages") || 1),
      );
      for (const variation of variations.data) {
        seenKeys.push(`variation:${variation.id}`);
        await upsertVariation({
          storeId,
          channelProductId: channelProduct._id,
          productId: product.id,
          variation,
          generation,
        });
      }
      variationPage++;
    } while (variationPage <= variationPages);
    await WooCommerceVariationModel.updateMany(
      {
        connected_store_id: storeId,
        external_product_id: String(product.id),
        external_item_key: { $nin: seenKeys },
        archived_at: null,
      },
      { $set: { archived_at: new Date() } },
    );
  } else {
    await upsertVariation({
      storeId,
      channelProductId: channelProduct._id,
      productId: product.id,
      simpleProduct: product,
      generation,
    });
  }
}

export async function syncWooProduct(
  connectedStoreId: string,
  externalProductId: string,
) {
  integrationLog("woocommerce.product_sync_started", {
    store_id: connectedStoreId,
    external_product_id: externalProductId,
  });
  const store = await ConnectedStoreModel.findById(connectedStoreId);
  if (!store) throw new Error("Connected store not found");
  const client = new WooCommerceClient(
    store.normalized_url,
    await loadWooCredentials(connectedStoreId),
  );
  const response = await client.get<WooProduct>(
    `products/${externalProductId}`,
  );
  await upsertWooProduct({
    client,
    storeId: store._id.toString(),
    product: response.data,
    generation: `event:${randomUUID()}`,
  });
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { product_last_sync_at: new Date() } },
  );
  integrationLog("woocommerce.product_sync_succeeded", {
    store_id: connectedStoreId,
    external_product_id: externalProductId,
  });
}

export async function updateWooProductDetails(
  connectedStoreId: string,
  externalProductId: string,
  input: { name: string; price?: number },
) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "woocommerce",
    status: { $ne: "disconnected" },
  });
  if (!store) throw new Error("Connected WooCommerce store not found");

  const localProduct = await WooCommerceProductModel.findOne({
    connected_store_id: store._id,
    external_product_id: externalProductId,
    archived_at: null,
  }).select("product_type");
  if (!localProduct) throw new Error("WooCommerce product not found");
  if (localProduct.product_type === "variable" && input.price !== undefined) {
    throw new Error(
      "Variable product prices are controlled by variations and cannot be edited here",
    );
  }

  integrationLog("woocommerce.product_update_started", {
    store_id: connectedStoreId,
    external_product_id: externalProductId,
  });
  const client = new WooCommerceClient(
    store.normalized_url,
    await loadWooCredentials(connectedStoreId),
  );
  const updatePayload: Record<string, string> = { name: input.name };
  if (input.price !== undefined) {
    updatePayload.regular_price = input.price.toFixed(2);
    // The admin form edits the effective price, not Woo's sale schedule.
    updatePayload.sale_price = "";
  }
  const response = await client.put<WooProduct>(
    `products/${externalProductId}`,
    updatePayload,
  );
  await upsertWooProduct({
    client,
    storeId: store._id.toString(),
    product: response.data,
    generation: `admin:${randomUUID()}`,
  });
  const syncedAt = new Date();
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { product_last_sync_at: syncedAt } },
  );
  integrationLog("woocommerce.product_update_succeeded", {
    store_id: connectedStoreId,
    external_product_id: externalProductId,
  });
  return WooCommerceProductModel.findOne({
    connected_store_id: store._id,
    external_product_id: externalProductId,
  }).lean();
}

export async function archiveWooProduct(
  connectedStoreId: string,
  externalProductId: string,
) {
  const archivedAt = new Date();
  const product = await WooCommerceProductModel.findOneAndUpdate(
    {
      connected_store_id: connectedStoreId,
      external_product_id: externalProductId,
    },
    { $set: { archived_at: archivedAt, last_synced_at: archivedAt } },
    { new: true },
  );
  if (!product) return;
  const variants = await WooCommerceVariationModel.find({
    connected_store_id: connectedStoreId,
    external_product_id: externalProductId,
  }).select("_id");
  await WooCommerceVariationModel.updateMany(
    { _id: { $in: variants.map((item) => item._id) } },
    { $set: { archived_at: archivedAt, last_synced_at: archivedAt } },
  );
  await WooCommerceProductMappingModel.updateMany(
    { woocommerce_variation_id: { $in: variants.map((item) => item._id) } },
    { $set: { mapping_status: "archived", last_synced_at: archivedAt } },
  );
  await ConnectedStoreModel.updateOne(
    { _id: connectedStoreId },
    { $set: { product_last_sync_at: archivedAt } },
  );
}

export async function syncWooCatalog(connectedStoreId: string) {
  const startedAt = Date.now();
  integrationLog("woocommerce.catalog_sync_started", {
    store_id: connectedStoreId,
  });
  const store = await ConnectedStoreModel.findById(connectedStoreId);
  if (!store) throw new Error("Connected store not found");
  const client = new WooCommerceClient(
    store.normalized_url,
    await loadWooCredentials(connectedStoreId),
  );
  const generation = randomUUID();
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { "initial_sync.products": "running" } },
  );

  let page = 1;
  let totalPages = 1;
  let importedProducts = 0;
  do {
    const response = await client.get<WooProduct[]>("products", {
      page,
      per_page: 100,
      orderby: "id",
      order: "asc",
    });
    totalPages = Math.max(
      1,
      Number(response.headers.get("x-wp-totalpages") || 1),
    );
    integrationLog("woocommerce.catalog_page_received", {
      store_id: connectedStoreId,
      page,
      total_pages: totalPages,
      products: response.data.length,
    });
    for (const product of response.data) {
      await upsertWooProduct({
        client,
        storeId: store._id.toString(),
        product,
        generation,
      });
      importedProducts++;
    }
    page++;
  } while (page <= totalPages);

  const archivedAt = new Date();
  const archivedProducts = await WooCommerceProductModel.updateMany(
    {
      connected_store_id: store._id,
      sync_generation: { $ne: generation },
      archived_at: null,
    },
    { $set: { archived_at: archivedAt } },
  );
  const archivedVariants = await WooCommerceVariationModel.find({
    connected_store_id: store._id,
    sync_generation: { $ne: generation },
    archived_at: null,
  }).select("_id");
  await WooCommerceVariationModel.updateMany(
    { _id: { $in: archivedVariants.map((item) => item._id) } },
    { $set: { archived_at: archivedAt } },
  );
  await WooCommerceProductMappingModel.updateMany(
    {
      woocommerce_variation_id: {
        $in: archivedVariants.map((item) => item._id),
      },
    },
    { $set: { mapping_status: "archived" } },
  );
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    {
      $set: {
        "initial_sync.products": "complete",
        product_last_sync_at: new Date(),
      },
    },
  );
  integrationLog("woocommerce.catalog_sync_succeeded", {
    store_id: connectedStoreId,
    imported_products: importedProducts,
    archived_products: archivedProducts.modifiedCount,
    archived_variations: archivedVariants.length,
    duration_ms: Date.now() - startedAt,
  });
}
