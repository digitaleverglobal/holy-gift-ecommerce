import "server-only";
import { sameWebhookPath } from "@/integrations/core/webhookIdentity";
import { randomBytes } from "node:crypto";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { getPublicIntegrationOrigin } from "@/integrations/core/publicIntegrationOrigin";
import { integrationLog } from "@/integrations/core/logger";
import { loadWooCredentials } from "./credentials";
import { WooCommerceClient } from "./client";

export const WOO_WEBHOOK_TOPICS = [
  "order.created",
  "order.updated",
  "order.deleted",
  "product.created",
  "product.updated",
  "product.deleted",
] as const;

interface WooWebhookRecord {
  id: number;
  name: string;
  status: "active" | "paused" | "disabled";
  topic: string;
  delivery_url: string;
}

export async function registerWooWebhooks(connectedStoreId: string) {
  const store = await ConnectedStoreModel.findById(connectedStoreId).select(
    "+public_webhook_key",
  );
  if (!store) throw new Error("Connected store not found");
  const deliveryUrl = `${getPublicIntegrationOrigin()}/api/integrations/woocommerce/webhooks/${store.public_webhook_key}`;
  integrationLog("woocommerce.webhook_registration_started", {
    store_id: connectedStoreId,
    delivery_origin: new URL(deliveryUrl).origin,
    required_topics: WOO_WEBHOOK_TOPICS.length,
  });
  const client = new WooCommerceClient(
    store.normalized_url,
    await loadWooCredentials(connectedStoreId),
  );
  const remoteWebhooks: WooWebhookRecord[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const current = await client.get<WooWebhookRecord[]>("webhooks", {
      per_page: 100,
      page,
    });
    remoteWebhooks.push(...current.data);
    totalPages = Number(current.headers.get("x-wp-totalpages") || 1);
    page++;
  } while (page <= totalPages);
  integrationLog("woocommerce.remote_webhooks_received", {
    store_id: connectedStoreId,
    remote_webhooks: remoteWebhooks.length,
  });

  for (const topic of WOO_WEBHOOK_TOPICS) {
    const local = await StoreWebhookModel.findOne({
      connected_store_id: store._id,
      topic,
    });
    const ownedRemote = remoteWebhooks.find(
      (item) =>
        item.topic === topic &&
        (String(item.id) === local?.external_webhook_id ||
          (item.name.startsWith("Holy Gift Commerce:") &&
            sameWebhookPath(item.delivery_url, deliveryUrl))),
    );
    const secret = randomBytes(32).toString("base64url");
    const body = {
      name: `Holy Gift Commerce: ${topic}`,
      topic,
      delivery_url: deliveryUrl,
      secret,
      status: "active",
    };
    const remote = ownedRemote
      ? await client.put<WooWebhookRecord>(`webhooks/${ownedRemote.id}`, body)
      : await client.post<WooWebhookRecord>("webhooks", body);

    await StoreWebhookModel.findOneAndUpdate(
      { connected_store_id: store._id, topic },
      {
        $set: {
          external_webhook_id: String(remote.data.id),
          delivery_url: deliveryUrl,
          secret,
          status: remote.data.status,
          last_verified_at: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    if (
      local &&
      ownedRemote &&
      local.external_webhook_id !== String(ownedRemote.id)
    ) {
      // The local record is replaced by the exact remote webhook we just rotated.
      await StoreWebhookModel.updateOne(
        { _id: local._id },
        { $set: { external_webhook_id: String(ownedRemote.id) } },
      );
    }
    integrationLog("woocommerce.webhook_registered", {
      store_id: connectedStoreId,
      topic,
      action: ownedRemote ? "updated" : "created",
      external_webhook_id: String(remote.data.id),
      status: remote.data.status,
    });
  }
  integrationLog("woocommerce.webhook_registration_succeeded", {
    store_id: connectedStoreId,
    registered_topics: WOO_WEBHOOK_TOPICS.length,
  });
}
