import "server-only";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import type { IIntegrationJob } from "@/features/admin/integrations/schema/integrationJob.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { WooCommerceProductModel } from "@/features/admin/integrations/schema/channelCatalog.schema";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { integrationLog } from "@/integrations/core/logger";
import { loadWooCredentials } from "./credentials";
import { WooCommerceClient } from "./client";
import type { WooOrder, WooSystemStatus } from "./types";
import {
  registerWooWebhooks,
  WOO_WEBHOOK_TOPICS,
} from "./webhookRegistration";
import {
  archiveWooProduct,
  syncWooCatalog,
  syncWooProduct,
} from "./catalogSync";
import { importWooOrder } from "./orderSync";

function orderFromWebhookPayload(
  payload: unknown,
  expectedResourceId: string,
): WooOrder {
  if (!payload || typeof payload !== "object") {
    throw new Error("WooCommerce order webhook payload is not an object");
  }
  const order = payload as WooOrder;
  const orderId = Number(order.id);
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    throw new Error("WooCommerce order webhook payload has no valid order ID");
  }
  if (String(orderId) !== expectedResourceId) {
    throw new Error(
      "WooCommerce order webhook resource ID does not match its payload",
    );
  }
  return order;
}

async function completeIgnoredOrderEvent(input: {
  eventId: unknown;
  storeId: string;
  eventType: string;
  resourceId?: string;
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
  integrationLog("woocommerce.order_webhook_ignored", {
    store_id: input.storeId,
    integration_event_id: String(input.eventId),
    event_type: input.eventType,
    external_resource_id: input.resourceId,
    processing_result: input.result,
    reason: input.message,
  });
}

async function inactiveOrderProductIds(
  connectedStoreId: string,
  order: WooOrder,
) {
  const productIds = [
    ...new Set(
      (order.line_items || [])
        .map((item) => Number(item.product_id))
        .filter((id) => Number.isSafeInteger(id) && id > 0)
        .map(String),
    ),
  ];
  if (!productIds.length) return ["missing-product-reference"];

  const activeProducts = await WooCommerceProductModel.find({
    connected_store_id: connectedStoreId,
    external_product_id: { $in: productIds },
    archived_at: null,
    is_active: { $ne: false },
  }).distinct("external_product_id");
  const activeSet = new Set(activeProducts.map(String));
  return productIds.filter((id) => !activeSet.has(id));
}

async function validateConnection(
  connectedStoreId: string,
  connectionRunId: string,
) {
  integrationLog("woocommerce.connection_validation_started", {
    store_id: connectedStoreId,
  });
  const store = await ConnectedStoreModel.findById(connectedStoreId);
  if (!store) throw new Error("Connected store not found");
  const client = new WooCommerceClient(
    store.normalized_url,
    await loadWooCredentials(connectedStoreId),
  );
  const response = await client.get<WooSystemStatus>("system_status");
  const status = response.data;
  // A successful authenticated system_status response already proves REST
  // access. The legacy api_enabled setting can be false even while wc/v3 is
  // fully available, so it must not block the integration pipeline.
  const reportedHomeUrl = status.environment?.home_url
    ? new URL(status.environment.home_url)
    : undefined;
  const connectedUrl = new URL(store.normalized_url);
  if (
    reportedHomeUrl &&
    (reportedHomeUrl.hostname.toLowerCase() !==
      connectedUrl.hostname.toLowerCase() ||
      (reportedHomeUrl.port &&
        connectedUrl.port &&
        reportedHomeUrl.port !== connectedUrl.port))
  ) {
    throw new Error(
      "WooCommerce home URL does not match the connected store URL",
    );
  }
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    {
      $set: {
        currency: status.settings?.currency?.toUpperCase(),
        timezone: status.environment?.default_timezone || "UTC",
        wc_version: status.environment?.version,
        wp_version: status.environment?.wp_version,
        status: "syncing",
        connected_at: new Date(),
      },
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
    jobType: "woocommerce_register_webhooks",
    idempotencyKey: `woo:webhooks:${store._id}:${connectionRunId}`,
    priority: 95,
  });
  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    jobType: "woocommerce_catalog_full_sync",
    idempotencyKey: `woo:catalog-initial:${store._id}:${connectionRunId}`,
    priority: 90,
  });
  integrationLog("woocommerce.connection_validation_succeeded", {
    store_id: connectedStoreId,
    currency: status.settings?.currency?.toUpperCase(),
    wc_version: status.environment?.version,
  });
}

async function activateStoreWhenReady(connectedStoreId: string) {
  const [store, activeWebhooks] = await Promise.all([
    ConnectedStoreModel.findById(connectedStoreId)
      .select("initial_sync.products status")
      .lean(),
    StoreWebhookModel.countDocuments({
      connected_store_id: connectedStoreId,
      topic: { $in: WOO_WEBHOOK_TOPICS },
      status: "active",
    }),
  ]);
  if (
    store?.initial_sync.products === "complete" &&
    activeWebhooks === WOO_WEBHOOK_TOPICS.length
  ) {
    await ConnectedStoreModel.updateOne(
      { _id: connectedStoreId, status: { $nin: ["disconnected", "auth_error"] } },
      { $set: { status: "active" } },
    );
    integrationLog("woocommerce.store_activated", {
      store_id: connectedStoreId,
    });
  }
}

async function processWebhookEvent(job: IIntegrationJob) {
  if (!job.integration_event_id) throw new Error("Webhook job has no event ID");
  const event = await IntegrationEventModel.findById(job.integration_event_id);
  if (!event) throw new Error("Integration event not found");
  await IntegrationEventModel.updateOne(
    { _id: event._id },
    { $set: { status: "processing" }, $inc: { attempt_count: 1 } },
  );
  const resourceId = event.external_resource_id;
  integrationLog("woocommerce.webhook_processing_started", {
    store_id: event.connected_store_id.toString(),
    integration_event_id: event._id.toString(),
    event_type: event.event_type,
    external_resource_id: resourceId,
  });
  try {
    const storeId = event.connected_store_id.toString();
    if (event.event_type.startsWith("order.")) {
      const store = await ConnectedStoreModel.findById(event.connected_store_id)
        .select("is_active")
        .lean();
      if (!store) throw new Error("Connected store not found");
      if (store.is_active === false) {
        await completeIgnoredOrderEvent({
          eventId: event._id,
          storeId,
          eventType: event.event_type,
          resourceId,
          result: "ignored_store_inactive",
          message:
            "The store is inactive. Catalog webhooks remain enabled, but order processing is disabled.",
        });
        return;
      }
    }

    if (event.event_type === "order.created") {
      if (!resourceId)
        throw new Error("WooCommerce order event has no resource ID");
      const order = orderFromWebhookPayload(event.parsed_payload, resourceId);
      const inactiveProducts = await inactiveOrderProductIds(storeId, order);
      if (inactiveProducts.length) {
        await completeIgnoredOrderEvent({
          eventId: event._id,
          storeId,
          eventType: event.event_type,
          resourceId,
          result: "ignored_product_inactive",
          message: `Order contains inactive or unavailable product IDs: ${inactiveProducts.join(", ")}`,
        });
        return;
      }
      await importWooOrder(storeId, order);
    } else if (event.event_type === "order.updated") {
      if (!resourceId)
        throw new Error("WooCommerce order event has no resource ID");
      const existingOrder = await OrderModel.exists({
        connected_store_id: event.connected_store_id,
        external_order_id: resourceId,
      });
      if (existingOrder) {
        await importWooOrder(
          storeId,
          orderFromWebhookPayload(event.parsed_payload, resourceId),
        );
      }
    } else if (event.event_type === "order.deleted") {
      if (resourceId) {
        await OrderModel.updateOne(
          {
            connected_store_id: event.connected_store_id,
            external_order_id: resourceId,
          },
          {
            $set: {
              woo_status: "trash",
              sync_status: "needs_review",
              sync_conflict_reason:
                "Order was deleted or trashed in WooCommerce",
              last_synced_at: new Date(),
              last_change_origin: "woocommerce_webhook",
            },
          },
        );
      }
    } else if (
      event.event_type === "product.created" ||
      event.event_type === "product.updated"
    ) {
      if (!resourceId)
        throw new Error("WooCommerce product event has no resource ID");
      await syncWooProduct(event.connected_store_id.toString(), resourceId);
    } else if (event.event_type === "product.deleted") {
      if (resourceId) {
        await archiveWooProduct(
          event.connected_store_id.toString(),
          resourceId,
        );
      }
    }
    await IntegrationEventModel.updateOne(
      { _id: event._id },
      {
        $set: {
          status: "succeeded",
          processed_at: new Date(),
          processing_result: "processed",
        },
        $unset: {
          error_code: 1,
          error_message: 1,
          processing_message: 1,
        },
      },
    );
    integrationLog("woocommerce.webhook_processing_succeeded", {
      store_id: event.connected_store_id.toString(),
      integration_event_id: event._id.toString(),
      event_type: event.event_type,
      external_resource_id: resourceId,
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

export async function processWooIntegrationJob(job: IIntegrationJob) {
  const storeId = job.connected_store_id.toString();
  switch (job.job_type) {
    case "woocommerce_validate_connection":
      await validateConnection(storeId, job._id.toString());
      return;
    case "woocommerce_register_webhooks":
      await registerWooWebhooks(storeId);
      await activateStoreWhenReady(storeId);
      return;
    case "woocommerce_catalog_full_sync":
    case "woocommerce_product_reconciliation":
      await syncWooCatalog(storeId);
      await activateStoreWhenReady(storeId);
      return;
    case "woocommerce_webhook_event":
      await processWebhookEvent(job);
      return;
    default:
      throw new Error(`Unsupported integration job: ${job.job_type}`);
  }
}
