import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import {
  ShopifyProductModel,
  ShopifyVariantModel,
  WooCommerceProductModel,
  WooCommerceVariationModel,
} from "@/features/admin/integrations/schema/channelCatalog.schema";
import {
  ShopifyProductMappingModel,
  WooCommerceProductMappingModel,
} from "@/features/admin/integrations/schema/channelProductMapping.schema";
import { ExternalCustomerIdentityModel } from "@/features/admin/integrations/schema/externalCustomerIdentity.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { IntegrationJobModel } from "@/features/admin/integrations/schema/integrationJob.schema";
import { SyncCheckpointModel } from "@/features/admin/integrations/schema/syncCheckpoint.schema";
import {
  OrderItemModel,
  OrderModel,
} from "@/features/admin/orders/schema/orderSchema";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import { getIntegrationQueue } from "@/integrations/core/jobQueue";
import { loadWooCredentials } from "@/integrations/woocommerce/credentials";
import { WooCommerceClient } from "@/integrations/woocommerce/client";
import { deleteShopifyWebhooks } from "@/integrations/shopify/webhookRegistration";
import { getServerAuthSession } from "@/lib/authOptions";

const DETACH_BATCH_SIZE = 1000;
const updateStoreSchema = z.object({ is_active: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid store ID" },
      { status: 400 },
    );
  }
  const parsed = updateStoreSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "A valid store availability is required" },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const store = await ConnectedStoreModel.findOneAndUpdate(
    { _id: id, status: { $ne: "disconnected" } },
    { $set: { is_active: parsed.data.is_active } },
    { new: true },
  ).lean();
  if (!store) {
    return NextResponse.json(
      { success: false, message: "Connected store not found" },
      { status: 404 },
    );
  }
  await invalidateConnectedStoresCache();
  return NextResponse.json({
    success: true,
    message: parsed.data.is_active
      ? "Store activated for order processing"
      : "Store order processing paused; catalog webhooks remain enabled",
    data: store,
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid store ID" },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const store = await ConnectedStoreModel.findOne({
    _id: id,
    platform: { $in: ["woocommerce", "shopify"] },
  }).select("platform normalized_url display_name status");
  if (!store) {
    return NextResponse.json(
      { success: false, message: "Connected store not found" },
      { status: 404 },
    );
  }

  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { status: "disconnected", disconnected_at: new Date() } },
  );
  await invalidateConnectedStoresCache();

  const jobRecords = await IntegrationJobModel.find({
    connected_store_id: store._id,
  }).select("queue_job_id");
  const queue = getIntegrationQueue();
  let activeJobs = 0;
  await Promise.all(
    jobRecords.map(async (record) => {
      if (!record.queue_job_id) return;
      const queueJob = await queue.getJob(record.queue_job_id);
      if (!queueJob) return;
      if ((await queueJob.getState()) === "active") {
        activeJobs++;
        return;
      }
      await queueJob.remove().catch(() => undefined);
    }),
  );

  if (activeJobs > 0) {
    return NextResponse.json(
      {
        success: false,
        message: `${activeJobs} synchronization job(s) are finishing. The store is paused; retry removal shortly.`,
      },
      { status: 409 },
    );
  }

  const localWebhooks = await StoreWebhookModel.find({
    connected_store_id: store._id,
  }).select("external_webhook_id");
  let remoteWebhooksDeleted = 0;
  let remoteWebhooksFailed = 0;
  if (localWebhooks.length && store.platform === "woocommerce") {
    try {
      const client = new WooCommerceClient(
        store.normalized_url,
        await loadWooCredentials(store._id.toString()),
      );
      const outcomes = await Promise.allSettled(
        localWebhooks.map((webhook) =>
          client.delete(`webhooks/${webhook.external_webhook_id}`, {
            force: true,
          }),
        ),
      );
      remoteWebhooksDeleted = outcomes.filter(
        (outcome) => outcome.status === "fulfilled",
      ).length;
      remoteWebhooksFailed = outcomes.length - remoteWebhooksDeleted;
    } catch {
      remoteWebhooksFailed = localWebhooks.length;
    }
  } else if (localWebhooks.length && store.platform === "shopify") {
    try {
      const outcome = await deleteShopifyWebhooks(store._id.toString());
      remoteWebhooksDeleted = outcome.deleted;
      remoteWebhooksFailed = outcome.failed;
    } catch {
      remoteWebhooksFailed = localWebhooks.length;
    }
  }

  const preservedOrders = await OrderModel.countDocuments({
    connected_store_id: store._id,
  });
  const variationIds = await WooCommerceVariationModel.find({
    connected_store_id: store._id,
  }).distinct("_id");
  const shopifyVariantIds = await ShopifyVariantModel.find({
    connected_store_id: store._id,
  }).distinct("_id");

  const mongoSession = await mongoose.startSession();
  const deleted = {
    products: 0,
    variations: 0,
    mappings: 0,
    shopify_products: 0,
    shopify_variants: 0,
    shopify_mappings: 0,
    webhooks: 0,
    credentials: 0,
    connection_attempts: 0,
    customer_identities: 0,
    integration_events: 0,
    integration_jobs: 0,
    sync_checkpoints: 0,
    detached_order_items: 0,
  };

  try {
    await mongoSession.withTransaction(async () => {
      for (
        let index = 0;
        index < variationIds.length;
        index += DETACH_BATCH_SIZE
      ) {
        const result = await OrderItemModel.updateMany(
          {
            woocommerce_variation_id: {
              $in: variationIds.slice(index, index + DETACH_BATCH_SIZE),
            },
          },
          { $unset: { woocommerce_variation_id: 1 } },
          { session: mongoSession },
        );
        deleted.detached_order_items += result.modifiedCount;
      }

      for (
        let index = 0;
        index < shopifyVariantIds.length;
        index += DETACH_BATCH_SIZE
      ) {
        const result = await OrderItemModel.updateMany(
          {
            shopify_variant_id: {
              $in: shopifyVariantIds.slice(index, index + DETACH_BATCH_SIZE),
            },
          },
          { $unset: { shopify_variant_id: 1 } },
          { session: mongoSession },
        );
        deleted.detached_order_items += result.modifiedCount;
      }

      deleted.mappings = (
        await WooCommerceProductMappingModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.variations = (
        await WooCommerceVariationModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.products = (
        await WooCommerceProductModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.shopify_mappings = (
        await ShopifyProductMappingModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.shopify_variants = (
        await ShopifyVariantModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.shopify_products = (
        await ShopifyProductModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.webhooks = (
        await StoreWebhookModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.credentials = (
        await StoreCredentialModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.connection_attempts = (
        await StoreConnectionAttemptModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.customer_identities = (
        await ExternalCustomerIdentityModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.integration_events = (
        await IntegrationEventModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.integration_jobs = (
        await IntegrationJobModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      deleted.sync_checkpoints = (
        await SyncCheckpointModel.deleteMany(
          { connected_store_id: store._id },
          { session: mongoSession },
        )
      ).deletedCount;
      await ConnectedStoreModel.deleteOne(
        { _id: store._id },
        { session: mongoSession },
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  await invalidateConnectedStoresCache();
  return NextResponse.json({
    success: true,
    message:
      `${store.platform === "shopify" ? "Shopify" : "WooCommerce"} store and integration data removed; historical orders preserved.`,
    data: {
      deleted,
      preserved_orders: preservedOrders,
      remote_webhooks_deleted: remoteWebhooksDeleted,
      remote_webhooks_failed: remoteWebhooksFailed,
      manual_api_key_revocation_required: store.platform === "woocommerce",
    },
  });
}
