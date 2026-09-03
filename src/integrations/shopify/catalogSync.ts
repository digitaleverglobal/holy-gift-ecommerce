import "server-only";
import { randomUUID } from "node:crypto";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import {
  ShopifyProductModel,
  ShopifyVariantModel,
} from "@/features/admin/integrations/schema/channelCatalog.schema";
import { ShopifyProductMappingModel } from "@/features/admin/integrations/schema/channelProductMapping.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { stableJsonHash } from "@/integrations/core/hash";
import { integrationLog } from "@/integrations/core/logger";
import { ShopifyAdminClient } from "./client";

interface ShopifyImage {
  url: string;
  altText?: string | null;
}
interface ShopifyVariantNode {
  id: string;
  legacyResourceId: string;
  title?: string;
  sku?: string | null;
  barcode?: string | null;
  price?: string;
  compareAtPrice?: string | null;
  inventoryQuantity?: number | null;
  updatedAt?: string;
  selectedOptions?: Array<{ name: string; value: string }>;
  image?: ShopifyImage | null;
  inventoryItem?: { id: string; tracked: boolean } | null;
}
interface ShopifyProductNode {
  id: string;
  legacyResourceId: string;
  title: string;
  handle?: string;
  productType?: string;
  vendor?: string;
  status?: string;
  updatedAt?: string;
  onlineStoreUrl?: string | null;
  featuredMedia?: { preview?: { image?: ShopifyImage | null } | null } | null;
  media?: { nodes: Array<{ image?: ShopifyImage | null }> };
  variants: {
    nodes: ShopifyVariantNode[];
    pageInfo: { hasNextPage: boolean; endCursor?: string | null };
  };
}

const PRODUCT_FIELDS = `
  id legacyResourceId title handle productType vendor status updatedAt onlineStoreUrl
  featuredMedia { preview { image { url altText } } }
  media(first: 20) { nodes { ... on MediaImage { image { url altText } } } }
  variants(first: 100) {
    nodes {
      id legacyResourceId title sku barcode price compareAtPrice inventoryQuantity updatedAt
      selectedOptions { name value }
      image { url altText }
      inventoryItem { id tracked }
    }
    pageInfo { hasNextPage endCursor }
  }
`;

function numberValue(value?: string | number | null) {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function productImages(product: ShopifyProductNode) {
  const images = (product.media?.nodes || [])
    .map((node) => node.image)
    .filter((image): image is ShopifyImage => Boolean(image?.url))
    .map((image) => ({ src: image.url, alt: image.altText }));
  if (!images.length) {
    const image = product.featuredMedia?.preview?.image;
    if (image?.url) images.push({ src: image.url, alt: image.altText });
  }
  return images;
}

async function automaticMapping(
  storeId: string,
  shopifyVariantId: unknown,
  sku?: string | null,
  barcode?: string | null,
) {
  const existing = await ShopifyProductMappingModel.findOne({
    connected_store_id: storeId,
    shopify_variant_id: shopifyVariantId,
  });
  if (
    existing?.mapping_status === "mapped" &&
    existing.mapping_source === "manual"
  )
    return;

  let candidates = sku
    ? await ProductVariantModel.find({ SKU: sku.trim().toUpperCase() }).limit(2)
    : [];
  let source: "sku" | "barcode" | undefined = candidates.length
    ? "sku"
    : undefined;
  if (!candidates.length && barcode) {
    candidates = await ProductVariantModel.find({
      barcode: barcode.trim(),
    }).limit(2);
    source = candidates.length ? "barcode" : undefined;
  }
  const match = candidates.length === 1 ? candidates[0] : null;
  await ShopifyProductMappingModel.findOneAndUpdate(
    { connected_store_id: storeId, shopify_variant_id: shopifyVariantId },
    {
      $set: {
        product_id: match?.product_id,
        product_variant_id: match?._id,
        mapping_status: match
          ? "mapped"
          : candidates.length > 1
            ? "conflict"
            : "unmapped",
        mapping_source: match ? source : undefined,
        external_sku: sku || undefined,
        last_synced_at: new Date(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

async function fetchRemainingVariants(
  client: ShopifyAdminClient,
  product: ShopifyProductNode,
) {
  const variants = [...product.variants.nodes];
  let pageInfo = product.variants.pageInfo;
  while (pageInfo.hasNextPage && pageInfo.endCursor) {
    const data = await client.request<{
      product: { variants: ShopifyProductNode["variants"] } | null;
    }>(
      `query ProductVariants($id: ID!, $after: String) {
        product(id: $id) {
          variants(first: 100, after: $after) {
            nodes {
              id legacyResourceId title sku barcode price compareAtPrice inventoryQuantity updatedAt
              selectedOptions { name value }
              image { url altText }
              inventoryItem { id tracked }
            }
            pageInfo { hasNextPage endCursor }
          }
        }
      }`,
      { id: product.id, after: pageInfo.endCursor },
    );
    if (!data.product)
      throw new Error("Shopify product disappeared during variant sync");
    variants.push(...data.product.variants.nodes);
    pageInfo = data.product.variants.pageInfo;
  }
  return variants;
}

async function upsertShopifyProduct(input: {
  client: ShopifyAdminClient;
  storeId: string;
  product: ShopifyProductNode;
  generation: string;
}) {
  const variants = await fetchRemainingVariants(input.client, input.product);
  const images = productImages(input.product);
  const prices = variants
    .map((variant) => numberValue(variant.price))
    .filter((value): value is number => value !== undefined);
  const stockValues = variants
    .map((variant) => variant.inventoryQuantity)
    .filter((value): value is number => typeof value === "number");
  const channelProduct = await ShopifyProductModel.findOneAndUpdate(
    {
      connected_store_id: input.storeId,
      external_product_id: String(input.product.legacyResourceId),
    },
    {
      $set: {
        platform: "shopify",
        admin_graphql_id: input.product.id,
        name: input.product.title,
        handle: input.product.handle,
        product_type: variants.length > 1 ? "variable" : "simple",
        vendor: input.product.vendor,
        status: input.product.status?.toLowerCase(),
        online_store_url: input.product.onlineStoreUrl || undefined,
        images,
        price: prices.length ? Math.min(...prices) : undefined,
        regular_price: prices.length ? Math.min(...prices) : undefined,
        stock_quantity: stockValues.length
          ? stockValues.reduce((sum, value) => sum + value, 0)
          : null,
        variants_count: variants.length,
        external_updated_at: input.product.updatedAt
          ? new Date(input.product.updatedAt)
          : undefined,
        raw_payload: { ...input.product, variants: { nodes: variants } },
        payload_hash: stableJsonHash({ ...input.product, variants }),
        sync_generation: input.generation,
        last_synced_at: new Date(),
        archived_at: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const seenVariantIds: string[] = [];
  for (const variant of variants) {
    const externalVariantId = String(variant.legacyResourceId);
    seenVariantIds.push(externalVariantId);
    const variantImages = variant.image?.url
      ? [{ src: variant.image.url, alt: variant.image.altText }]
      : images.slice(0, 1);
    const channelVariant = await ShopifyVariantModel.findOneAndUpdate(
      {
        connected_store_id: input.storeId,
        external_variant_id: externalVariantId,
      },
      {
        $set: {
          shopify_product_id: channelProduct._id,
          platform: "shopify",
          external_product_id: String(input.product.legacyResourceId),
          admin_graphql_id: variant.id,
          external_item_key: `variant:${externalVariantId}`,
          title: variant.title,
          sku: variant.sku || undefined,
          barcode: variant.barcode || undefined,
          selected_options: variant.selectedOptions || [],
          images: variantImages,
          price: numberValue(variant.price),
          compare_at_price: numberValue(variant.compareAtPrice),
          inventory_quantity: variant.inventoryQuantity ?? null,
          inventory_item_id: variant.inventoryItem?.id,
          inventory_tracked: variant.inventoryItem?.tracked,
          external_updated_at: variant.updatedAt
            ? new Date(variant.updatedAt)
            : undefined,
          raw_payload: variant,
          payload_hash: stableJsonHash(variant),
          sync_generation: input.generation,
          last_synced_at: new Date(),
          archived_at: null,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    await automaticMapping(
      input.storeId,
      channelVariant._id,
      variant.sku,
      variant.barcode,
    );
  }
  const removedVariants = await ShopifyVariantModel.find({
    connected_store_id: input.storeId,
    external_product_id: String(input.product.legacyResourceId),
    external_variant_id: { $nin: seenVariantIds },
    archived_at: null,
  }).select("_id");
  if (removedVariants.length) {
    const archivedAt = new Date();
    await ShopifyVariantModel.updateMany(
      { _id: { $in: removedVariants.map((variant) => variant._id) } },
      { $set: { archived_at: archivedAt, last_synced_at: archivedAt } },
    );
    await ShopifyProductMappingModel.updateMany(
      {
        shopify_variant_id: {
          $in: removedVariants.map((variant) => variant._id),
        },
      },
      { $set: { mapping_status: "archived", last_synced_at: archivedAt } },
    );
  }
  return channelProduct;
}

async function loadProduct(client: ShopifyAdminClient, id: string) {
  const data = await client.request<{ product: ShopifyProductNode | null }>(
    `query ShopifyProduct($id: ID!) { product(id: $id) { ${PRODUCT_FIELDS} } }`,
    { id },
  );
  return data.product;
}

export async function syncShopifyProduct(
  connectedStoreId: string,
  externalProductId: string,
) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "shopify",
  });
  if (!store) throw new Error("Connected Shopify store not found");
  const client = new ShopifyAdminClient(connectedStoreId, store.normalized_url);
  const product = await loadProduct(
    client,
    `gid://shopify/Product/${externalProductId}`,
  );
  if (!product) {
    await archiveShopifyProduct(connectedStoreId, externalProductId);
    return null;
  }
  const result = await upsertShopifyProduct({
    client,
    storeId: connectedStoreId,
    product,
    generation: `event:${randomUUID()}`,
  });
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { product_last_sync_at: new Date() } },
  );
  return result;
}

export async function syncShopifyCatalog(connectedStoreId: string) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "shopify",
  });
  if (!store) throw new Error("Connected Shopify store not found");
  const client = new ShopifyAdminClient(connectedStoreId, store.normalized_url);
  const generation = randomUUID();
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { "initial_sync.products": "running" } },
  );
  let after: string | null = null;
  let hasNextPage = true;
  let imported = 0;
  while (hasNextPage) {
    const data: {
      products: {
        nodes: ShopifyProductNode[];
        pageInfo: { hasNextPage: boolean; endCursor?: string | null };
      };
    } = await client.request(
      `query ShopifyProducts($after: String) {
        products(first: 50, after: $after, sortKey: ID) {
          nodes { ${PRODUCT_FIELDS} }
          pageInfo { hasNextPage endCursor }
        }
      }`,
      { after },
    );
    for (const product of data.products.nodes) {
      await upsertShopifyProduct({
        client,
        storeId: connectedStoreId,
        product,
        generation,
      });
      imported++;
    }
    hasNextPage = data.products.pageInfo.hasNextPage;
    after = data.products.pageInfo.endCursor || null;
  }
  const archivedAt = new Date();
  await ShopifyProductModel.updateMany(
    {
      connected_store_id: store._id,
      sync_generation: { $ne: generation },
      archived_at: null,
    },
    { $set: { archived_at: archivedAt } },
  );
  const staleVariants = await ShopifyVariantModel.find({
    connected_store_id: store._id,
    sync_generation: { $ne: generation },
    archived_at: null,
  }).select("_id");
  await ShopifyVariantModel.updateMany(
    { _id: { $in: staleVariants.map((variant) => variant._id) } },
    { $set: { archived_at: archivedAt } },
  );
  await ShopifyProductMappingModel.updateMany(
    {
      shopify_variant_id: { $in: staleVariants.map((variant) => variant._id) },
    },
    { $set: { mapping_status: "archived", last_synced_at: archivedAt } },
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
  integrationLog("shopify.catalog_sync_succeeded", {
    store_id: connectedStoreId,
    imported_products: imported,
  });
}

export async function archiveShopifyProduct(
  connectedStoreId: string,
  externalProductId: string,
) {
  const archivedAt = new Date();
  await ShopifyProductModel.updateOne(
    {
      connected_store_id: connectedStoreId,
      external_product_id: externalProductId,
    },
    { $set: { archived_at: archivedAt, last_synced_at: archivedAt } },
  );
  const variants = await ShopifyVariantModel.find({
    connected_store_id: connectedStoreId,
    external_product_id: externalProductId,
  }).select("_id");
  await ShopifyVariantModel.updateMany(
    { _id: { $in: variants.map((variant) => variant._id) } },
    { $set: { archived_at: archivedAt, last_synced_at: archivedAt } },
  );
  await ShopifyProductMappingModel.updateMany(
    { shopify_variant_id: { $in: variants.map((variant) => variant._id) } },
    { $set: { mapping_status: "archived", last_synced_at: archivedAt } },
  );
  await ConnectedStoreModel.updateOne(
    { _id: connectedStoreId },
    { $set: { product_last_sync_at: archivedAt } },
  );
}

export async function updateShopifyProductDetails(
  connectedStoreId: string,
  externalProductId: string,
  input: { name: string; price?: number },
) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "shopify",
    status: { $ne: "disconnected" },
  });
  if (!store) throw new Error("Connected Shopify store not found");
  const product = await ShopifyProductModel.findOne({
    connected_store_id: store._id,
    external_product_id: externalProductId,
    archived_at: null,
  });
  if (!product) throw new Error("Shopify product not found");
  if (product.product_type === "variable" && input.price !== undefined) {
    throw new Error(
      "Products with multiple Shopify variants must be priced per variant",
    );
  }
  const client = new ShopifyAdminClient(connectedStoreId, store.normalized_url);
  const titleResult = await client.request<{
    productUpdate: { userErrors: Array<{ message: string }> };
  }>(
    `mutation UpdateProductTitle($product: ProductUpdateInput!) {
      productUpdate(product: $product) { userErrors { field message } }
    }`,
    { product: { id: product.admin_graphql_id, title: input.name } },
  );
  if (titleResult.productUpdate.userErrors.length) {
    throw new Error(
      titleResult.productUpdate.userErrors
        .map((error) => error.message)
        .join("; "),
    );
  }
  if (input.price !== undefined) {
    const variant = await ShopifyVariantModel.findOne({
      shopify_product_id: product._id,
      archived_at: null,
    }).select("admin_graphql_id");
    if (!variant) throw new Error("Shopify product has no active variant");
    const priceResult = await client.request<{
      productVariantsBulkUpdate: { userErrors: Array<{ message: string }> };
    }>(
      `mutation UpdateVariantPrice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
        productVariantsBulkUpdate(productId: $productId, variants: $variants) {
          userErrors { field message }
        }
      }`,
      {
        productId: product.admin_graphql_id,
        variants: [
          { id: variant.admin_graphql_id, price: input.price.toFixed(2) },
        ],
      },
    );
    if (priceResult.productVariantsBulkUpdate.userErrors.length) {
      throw new Error(
        priceResult.productVariantsBulkUpdate.userErrors
          .map((error) => error.message)
          .join("; "),
      );
    }
  }
  await syncShopifyProduct(connectedStoreId, externalProductId);
  return ShopifyProductModel.findById(product._id).lean();
}
