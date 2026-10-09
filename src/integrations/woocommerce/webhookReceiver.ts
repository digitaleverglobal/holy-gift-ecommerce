import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { sha256 } from "@/integrations/core/hash";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { integrationLog } from "@/integrations/core/logger";

export const MAX_WOO_WEBHOOK_BYTES = 2 * 1024 * 1024;

function rawPayloadRetentionDays() {
  const configured = Number(process.env.WOO_WEBHOOK_RAW_RETENTION_DAYS || 90);
  if (!Number.isFinite(configured)) return 90;
  return Math.min(3650, Math.max(1, Math.trunc(configured)));
}

function isValidSignature(
  rawPayload: Buffer,
  signature: string,
  secret: string,
) {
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

function safeOrigin(value: string | null): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return undefined;
  }
}

export async function receiveWooWebhook(input: {
  publicStoreKey: string;
  rawPayload: Buffer;
  headers: Headers;
}) {
  const now = new Date();
  const payloadHash = sha256(input.rawPayload);
  const topic = input.headers.get("x-wc-webhook-topic") || "unknown";
  const webhookId = input.headers.get("x-wc-webhook-id") || undefined;
  const deliveryId = input.headers.get("x-wc-webhook-delivery-id") || undefined;
  const source = safeOrigin(input.headers.get("x-wc-webhook-source"));
  const signature = input.headers.get("x-wc-webhook-signature") || "";
  const contentType = input.headers.get("content-type") || undefined;

  const store = await ConnectedStoreModel.findOne({
    public_webhook_key: input.publicStoreKey,
    platform: "woocommerce",
    status: { $nin: ["disconnected"] },
  }).select("+public_webhook_key normalized_url status");
  if (!store) {
    integrationLog(
      "woocommerce.webhook_rejected",
      { topic, reason: "store_not_found" },
      "warn",
    );
    return { accepted: false, status: 404 as const };
  }

  let parsedPayload: unknown;
  let parseError = false;
  try {
    parsedPayload = JSON.parse(input.rawPayload.toString("utf8"));
  } catch {
    parseError = true;
  }
  const externalResourceId =
    typeof parsedPayload === "object" && parsedPayload && "id" in parsedPayload
      ? String((parsedPayload as { id: unknown }).id)
      : undefined;

  const webhook = webhookId
    ? await StoreWebhookModel.findOne({
        connected_store_id: store._id,
        external_webhook_id: webhookId,
        topic,
      }).select("+secret")
    : null;
  let signatureValid = false;
  if (webhook?.secret && signature) {
    signatureValid = isValidSignature(
      input.rawPayload,
      signature,
      webhook.secret,
    );
  }
  const sourceMatches =
    !source || source === new URL(store.normalized_url).origin.toLowerCase();
  const valid = signatureValid && sourceMatches && !parseError;
  const eventKey =
    webhookId && deliveryId
      ? `delivery:${webhookId}:${deliveryId}:${payloadHash}`
      : `fallback:${topic}:${externalResourceId || "unknown"}:${payloadHash}`;
  const expiresAt = new Date(
    now.getTime() + rawPayloadRetentionDays() * 24 * 60 * 60 * 1000,
  );

  let event = await IntegrationEventModel.findOneAndUpdate(
    {
      connected_store_id: store._id,
      direction: "inbound",
      event_key: eventKey,
    },
    {
      $setOnInsert: {
        connected_store_id: store._id,
        platform: "woocommerce",
        direction: "inbound",
        event_key: eventKey,
        event_type: topic,
        external_resource_id: externalResourceId,
        webhook_id: webhookId,
        delivery_id: deliveryId,
        source_url: source,
        content_type: contentType,
        signature,
        signature_valid: valid,
        raw_payload: input.rawPayload,
        parsed_payload: parsedPayload,
        payload_hash: payloadHash,
        payload_size: input.rawPayload.length,
        status: valid ? "received" : "rejected",
        first_received_at: now,
        attempt_count: 0,
        expires_at: expiresAt,
        error_code: valid
          ? undefined
          : parseError
            ? "invalid_json"
            : !sourceMatches
              ? "source_mismatch"
              : "invalid_signature",
      },
      $set: { last_received_at: now },
      $inc: { receipt_count: 1 },
    },
    // receipt_count and last_received_at are deliberately absent from
    // $setOnInsert. MongoDB rejects an upsert when the same path is also
    // changed by $inc/$set, and schema defaults would recreate that conflict.
    { upsert: true, new: true, setDefaultsOnInsert: false },
  );

  // A proxy may strip a signature on the first attempt. An exact-byte retry can
  // promote that rejected event, but a different body has a different event key.
  if (valid && !event.signature_valid && event.status === "rejected") {
    const promoted = await IntegrationEventModel.findOneAndUpdate(
      { _id: event._id, status: "rejected", signature_valid: false },
      {
        $set: {
          signature,
          signature_valid: true,
          status: "received",
        },
        $unset: { error_code: 1, error_message: 1 },
      },
      { new: true },
    );
    if (promoted) event = promoted;
  }

  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { last_webhook_at: now } },
  );
  if (webhook) {
    await StoreWebhookModel.updateOne(
      { _id: webhook._id },
      { $set: { last_delivery_at: now } },
    );
  }

  if (!valid) {
    integrationLog(
      "woocommerce.webhook_rejected",
      {
        store_id: store._id.toString(),
        integration_event_id: event._id.toString(),
        topic,
        external_resource_id: externalResourceId,
        reason: parseError
          ? "invalid_json"
          : !sourceMatches
            ? "source_mismatch"
            : "invalid_signature",
      },
      "warn",
    );
    return { accepted: false, status: 401 as const, eventId: event._id };
  }

  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    integrationEventId: event._id,
    jobType: "woocommerce_webhook_event",
    idempotencyKey: `woo:event:${event._id}`,
    priority: topic.startsWith("order.") ? 80 : 60,
    payload: { topic, externalResourceId },
  });
  await IntegrationEventModel.updateOne(
    { _id: event._id, status: "received" },
    { $set: { status: "queued" } },
  );
  integrationLog("woocommerce.webhook_accepted", {
    store_id: store._id.toString(),
    integration_event_id: event._id.toString(),
    topic,
    external_resource_id: externalResourceId,
    payload_bytes: input.rawPayload.length,
  });
  return { accepted: true, status: 202 as const, eventId: event._id };
}
