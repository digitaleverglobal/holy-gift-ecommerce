import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { sha256 } from "@/integrations/core/hash";
import { integrationLog } from "@/integrations/core/logger";
import { shopifyAppConfig } from "./config";
import { normalizeShopifyDomain } from "./safeShopDomain";

export const MAX_SHOPIFY_WEBHOOK_BYTES = 3 * 1024 * 1024;

function retentionDays() {
  const configured = Number(
    process.env.SHOPIFY_WEBHOOK_RAW_RETENTION_DAYS || 30,
  );
  return Number.isFinite(configured)
    ? Math.min(3650, Math.max(1, Math.trunc(configured)))
    : 30;
}

function validHmac(rawPayload: Buffer, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(rawPayload).digest();
  let received: Buffer;
  try {
    received = Buffer.from(signature, "base64");
  } catch {
    return false;
  }
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

function normalizedTopic(topic: string) {
  return topic.replaceAll("/", "_").toUpperCase();
}

export async function receiveShopifyWebhook(input: {
  publicStoreKey: string;
  rawPayload: Buffer;
  headers: Headers;
}) {
  const now = new Date();
  const topic = (
    input.headers.get("x-shopify-topic") || "unknown"
  ).toLowerCase();
  const deliveryId = input.headers.get("x-shopify-webhook-id") || undefined;
  const eventId = input.headers.get("x-shopify-event-id") || undefined;
  const shopDomainHeader = input.headers.get("x-shopify-shop-domain") || "";
  const signature = input.headers.get("x-shopify-hmac-sha256") || "";
  const apiVersion = input.headers.get("x-shopify-api-version") || undefined;
  const payloadHash = sha256(input.rawPayload);
  const store = await ConnectedStoreModel.findOne({
    public_webhook_key: input.publicStoreKey,
    platform: "shopify",
    status: { $ne: "disconnected" },
  }).select("+public_webhook_key normalized_url");
  if (!store) return { accepted: false, status: 404 as const };

  let parsedPayload: unknown;
  let parseError = false;
  try {
    parsedPayload = JSON.parse(input.rawPayload.toString("utf8"));
  } catch {
    parseError = true;
  }
  const externalResourceId =
    parsedPayload && typeof parsedPayload === "object" && "id" in parsedPayload
      ? String((parsedPayload as { id: unknown }).id)
      : undefined;
  let shopMatches = false;
  try {
    shopMatches =
      normalizeShopifyDomain(shopDomainHeader) ===
      normalizeShopifyDomain(store.normalized_url);
  } catch {
    shopMatches = false;
  }
  const signatureValid = validHmac(
    input.rawPayload,
    signature,
    shopifyAppConfig().clientSecret,
  );
  const localWebhook = await StoreWebhookModel.findOne({
    connected_store_id: store._id,
    topic: normalizedTopic(topic),
    status: "active",
  });
  const valid =
    signatureValid && shopMatches && !parseError && Boolean(localWebhook);
  const eventKey = deliveryId
    ? `delivery:${deliveryId}`
    : `fallback:${topic}:${eventId || externalResourceId || "unknown"}:${payloadHash}`;
  let event = await IntegrationEventModel.findOneAndUpdate(
    {
      connected_store_id: store._id,
      direction: "inbound",
      event_key: eventKey,
    },
    {
      $setOnInsert: {
        connected_store_id: store._id,
        platform: "shopify",
        direction: "inbound",
        event_key: eventKey,
        event_type: topic,
        external_resource_id: externalResourceId,
        webhook_id: eventId,
        delivery_id: deliveryId,
        source_url: shopDomainHeader
          ? `https://${shopDomainHeader}`
          : undefined,
        content_type: input.headers.get("content-type") || undefined,
        signature,
        signature_valid: valid,
        raw_payload: input.rawPayload,
        parsed_payload: parsedPayload,
        payload_hash: payloadHash,
        payload_size: input.rawPayload.length,
        status: valid ? "received" : "rejected",
        first_received_at: now,
        attempt_count: 0,
        expires_at: new Date(now.getTime() + retentionDays() * 86_400_000),
        error_code: valid
          ? undefined
          : parseError
            ? "invalid_json"
            : !signatureValid
              ? "invalid_signature"
              : !shopMatches
                ? "shop_domain_mismatch"
                : "unregistered_topic",
      },
      $set: { last_received_at: now },
      $inc: { receipt_count: 1 },
    },
    { upsert: true, new: true, setDefaultsOnInsert: false },
  );
  if (valid && !event.signature_valid && event.status === "rejected") {
    const promoted = await IntegrationEventModel.findOneAndUpdate(
      { _id: event._id, status: "rejected", signature_valid: false },
      {
        $set: { signature, signature_valid: true, status: "received" },
        $unset: { error_code: 1, error_message: 1 },
      },
      { new: true },
    );
    if (promoted) event = promoted;
  }
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    {
      $set: {
        last_webhook_at: now,
        ...(apiVersion ? { api_version: apiVersion } : {}),
      },
    },
  );
  if (localWebhook) {
    await StoreWebhookModel.updateOne(
      { _id: localWebhook._id },
      { $set: { last_delivery_at: now } },
    );
  }
  if (!valid) {
    integrationLog(
      "shopify.webhook_rejected",
      {
        store_id: store._id.toString(),
        topic,
        integration_event_id: event._id.toString(),
        signature_valid: signatureValid,
        shop_matches: shopMatches,
        registered_topic: Boolean(localWebhook),
      },
      "warn",
    );
    return { accepted: false, status: 401 as const, eventId: event._id };
  }
  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    integrationEventId: event._id,
    jobType: "shopify_webhook_event",
    idempotencyKey: `shopify:event:${event._id}`,
    priority: topic.startsWith("orders/") ? 80 : 60,
    payload: { topic, externalResourceId },
  });
  await IntegrationEventModel.updateOne(
    { _id: event._id, status: "received" },
    { $set: { status: "queued" } },
  );
  integrationLog("shopify.webhook_accepted", {
    store_id: store._id.toString(),
    topic,
    integration_event_id: event._id.toString(),
  });
  return { accepted: true, status: 202 as const, eventId: event._id };
}
