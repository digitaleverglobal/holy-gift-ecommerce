import "server-only";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import type { IIntegrationJob } from "@/features/admin/integrations/schema/integrationJob.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { ShopifyProductModel } from "@/features/admin/integrations/schema/channelCatalog.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { integrationLog } from "@/integrations/core/logger";
import { ShopifyAdminClient } from "./client";
import {
  archiveShopifyProduct,
  syncShopifyCatalog,
  syncShopifyProduct,
} from "./catalogSync";
import { importShopifyOrder } from "./orderSync";
import type { ShopifyOrder } from "./types";
import {
  registerShopifyWebhooks,
  SHOPIFY_WEBHOOK_TOPICS,
} from "./webhookRegistration";

function orderPayload(payload: unknown, expectedId: string) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Shopify order webhook payload is not an object");
  }
  const order = payload as ShopifyOrder;
  if (
    !Number.isSafeInteger(Number(order.id)) ||
    String(order.id) !== expectedId
  ) {
    throw new Error(
      "Shopify order webhook resource ID does not match its payload",
    );
  }
  return order;
}

async function completeIgnored(input: {
  eventId: unknown;
  result: "ignored_store_inactive" | "ignored_product_inactive";
  message: string;
}) {
  await IntegrationEventModel.updateOne(
    { _id: input.eventId },
    {
      $set: {
        status: "succeeded",
        processed_at: new Date(),
        processing_result: input.result,
        processing_message: input.message,
      },
      $unset: { error_code: 1, error_message: 1 },
    },
  );
}

async function inactiveProductIds(
  connectedStoreId: string,
  order: ShopifyOrder,
) {
  const lines = order.line_items || [];
  const productIds = [
    ...new Set(
      lines
        .map((line) => Number(line.product_id))
        .filter((id) => Number.isSafeInteger(id) && id > 0)
        .map(String),
    ),
  ];
  const hasMissingProductReference = lines.some(
    (line) =>
      !Number.isSafeInteger(Number(line.product_id)) ||
      Number(line.product_id) <= 0,
  );
  if (!productIds.length || hasMissingProductReference) {
    return ["missing-product-reference"];
  }
  const activeIds = await ShopifyProductModel.find({
    connected_store_id: connectedStoreId,
    external_product_id: { $in: productIds },
    archived_at: null,
    is_active: { $ne: false },
  }).distinct("external_product_id");
  const active = new Set(activeIds.map(String));
  return productIds.filter((id) => !active.has(id));
}

async function validateConnection(
  connectedStoreId: string,
  connectionRunId: string,
) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "shopify",
  });
  if (!store) throw new Error("Connected Shopify store not found");
  const client = new ShopifyAdminClient(connectedStoreId, store.normalized_url);
  const data = await client.request<{
    shop: {
      id: string;
      name: string;
      myshopifyDomain: string;
      currencyCode: string;
      ianaTimezone: string;
      primaryDomain: { url: string };
    };
  }>(`query ShopifyConnection {
    shop { id name myshopifyDomain currencyCode ianaTimezone primaryDomain { url } }
  }`);
  const shopId = data.shop.id.split("/").pop();
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    {
      $set: {
        display_name: store.display_name || data.shop.name,
        shopify_shop_id: shopId,
        shopify_primary_domain: data.shop.primaryDomain?.url,
        currency: data.shop.currencyCode,
        timezone: data.shop.ianaTimezone,
        status: "syncing",
      },
      // Keep the first connection time (see the WooCommerce validator)
      $min: { connected_at: new Date() },
      $unset: { last_error_code: 1, last_error_message: 1 },
    },
  );
  await StoreCredentialModel.updateOne(
    { connected_store_id: store._id },
    { $set: { verified_at: new Date() } },
  );
  await StoreConnectionAttemptModel.updateMany(
    { connected_store_id: store._id, status: "credentials_received" },
    { $set: { status: "completed" } },
  );
  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    jobType: "shopify_register_webhooks",
    idempotencyKey: `shopify:webhooks:${store._id}:${connectionRunId}`,
    priority: 95,
  });
  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    jobType: "shopify_catalog_full_sync",
    idempotencyKey: `shopify:catalog-initial:${store._id}:${connectionRunId}`,
    priority: 90,
  });
}

async function activateStoreWhenReady(connectedStoreId: string) {
  const [store, activeWebhooks] = await Promise.all([
    ConnectedStoreModel.findById(connectedStoreId)
      .select("initial_sync.products status")
      .lean(),
    StoreWebhookModel.countDocuments({
      connected_store_id: connectedStoreId,
      topic: { $in: SHOPIFY_WEBHOOK_TOPICS },
      status: "active",
    }),
  ]);
  if (
    store?.initial_sync.products === "complete" &&
    activeWebhooks === SHOPIFY_WEBHOOK_TOPICS.length
  ) {
    await ConnectedStoreModel.updateOne(
      { _id: connectedStoreId, status: { $nin: ["disconnected", "auth_error"] } },
      { $set: { status: "active" } },
    );
  }
}

async function processWebhookEvent(job: IIntegrationJob) {
  if (!job.integration_event_id)
    throw new Error("Shopify webhook job has no event ID");
  const event = await IntegrationEventModel.findById(job.integration_event_id);
  if (!event) throw new Error("Shopify integration event not found");
  await IntegrationEventModel.updateOne(
    { _id: event._id },
    { $set: { status: "processing" }, $inc: { attempt_count: 1 } },
  );
  const storeId = event.connected_store_id.toString();
  const resourceId = event.external_resource_id;
  try {
    if (event.event_type === "app/uninstalled") {
      await Promise.all([
        ConnectedStoreModel.updateOne(
          { _id: event.connected_store_id },
          {
            $set: {
              status: "disconnected",
              is_active: false,
              disconnected_at: new Date(),
            },
          },
        ),
        StoreCredentialModel.updateOne(
          { connected_store_id: event.connected_store_id },
          { $set: { revoked_at: new Date() } },
        ),
        StoreWebhookModel.updateMany(
          { connected_store_id: event.connected_store_id },
          { $set: { status: "disabled" } },
        ),
      ]);
    } else if (event.event_type.startsWith("orders/")) {
      const store = await ConnectedStoreModel.findById(event.connected_store_id)
        .select("is_active")
        .lean();
      if (!store) throw new Error("Connected Shopify store not found");
      if (store.is_active === false) {
        await completeIgnored({
          eventId: event._id,
          result: "ignored_store_inactive",
          message:
            "The Shopify store is inactive; order processing is disabled.",
        });
        return;
      }
      if (!resourceId)
        throw new Error("Shopify order webhook has no resource ID");
      const payload = orderPayload(event.parsed_payload, resourceId);
      if (event.event_type === "orders/create") {
        const inactive = await inactiveProductIds(storeId, payload);
        if (inactive.length) {
          await completeIgnored({
            eventId: event._id,
            result: "ignored_product_inactive",
            message: `Order contains inactive or unavailable Shopify product IDs: ${inactive.join(", ")}`,
          });
          return;
        }
        await importShopifyOrder(storeId, payload);
      } else {
        const exists = await OrderModel.exists({
          connected_store_id: event.connected_store_id,
          external_order_id: resourceId,
        });
        if (exists) await importShopifyOrder(storeId, payload);
      }
    } else if (
      event.event_type === "products/create" ||
      event.event_type === "products/update"
    ) {
      if (!resourceId)
        throw new Error("Shopify product webhook has no resource ID");
      await syncShopifyProduct(storeId, resourceId);
    } else if (event.event_type === "products/delete") {
      if (resourceId) await archiveShopifyProduct(storeId, resourceId);
    }
    await IntegrationEventModel.updateOne(
      { _id: event._id },
      {
        $set: {
          status: "succeeded",
          processed_at: new Date(),
          processing_result: "processed",
        },
        $unset: { error_code: 1, error_message: 1, processing_message: 1 },
      },
    );
    integrationLog("shopify.webhook_processing_succeeded", {
      store_id: storeId,
      event_type: event.event_type,
      integration_event_id: event._id.toString(),
    });
  } catch (error) {
    await IntegrationEventModel.updateOne(
      { _id: event._id },
      {
        $set: {
          status: "failed",
          error_code: error instanceof Error ? error.name : "integration_error",
          error_message: (error instanceof Error
            ? error.message
            : "Unknown error"
          ).slice(0, 2000),
        },
      },
    );
    throw error;
  }
}

export async function processShopifyIntegrationJob(job: IIntegrationJob) {
  const storeId = job.connected_store_id.toString();
  switch (job.job_type) {
    case "shopify_validate_connection":
      await validateConnection(storeId, job._id.toString());
      return;
    case "shopify_register_webhooks":
      await registerShopifyWebhooks(storeId);
      await activateStoreWhenReady(storeId);
      return;
    case "shopify_catalog_full_sync":
    case "shopify_product_reconciliation":
      await syncShopifyCatalog(storeId);
      await activateStoreWhenReady(storeId);
      return;
    case "shopify_webhook_event":
      await processWebhookEvent(job);
      return;
    default:
      throw new Error(`Unsupported Shopify integration job: ${job.job_type}`);
  }
}
