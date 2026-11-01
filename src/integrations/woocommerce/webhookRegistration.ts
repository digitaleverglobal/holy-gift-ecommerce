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

export interface WooWebhookRecord {
  id: number;
  name: string;
  status: "active" | "paused" | "disabled";
  topic: string;
  delivery_url: string;
}

export function wooWebhookDeliveryUrl(publicWebhookKey: string) {
  return `${getPublicIntegrationOrigin()}/api/integrations/woocommerce/webhooks/${publicWebhookKey}`;
}

export async function listRemoteWooWebhooks(client: WooCommerceClient) {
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
  return remoteWebhooks;
}

export async function registerWooWebhooks(connectedStoreId: string) {
  const store = await ConnectedStoreModel.findById(connectedStoreId).select(
    "+public_webhook_key",
  );
  if (!store) throw new Error("Connected store not found");
  const deliveryUrl = wooWebhookDeliveryUrl(store.public_webhook_key);
  integrationLog("woocommerce.webhook_registration_started", {
    store_id: connectedStoreId,
    delivery_origin: new URL(deliveryUrl).origin,
    required_topics: WOO_WEBHOOK_TOPICS.length,
  });
  const client = new WooCommerceClient(
    store.normalized_url,
    await loadWooCredentials(connectedStoreId),
  );
  const remoteWebhooks = await listRemoteWooWebhooks(client);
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
  // Registration just set every topic's remote status, so it doubles as a
  // fresh health check (clears a "disabled" warning after a repair).
  const problems = (
    await StoreWebhookModel.find({
      connected_store_id: store._id,
      topic: { $in: WOO_WEBHOOK_TOPICS },
    })
      .select("topic status")
      .lean()
  )
    .filter((hook) => hook.status !== "active")
    .map((hook) => ({ topic: hook.topic, state: hook.status }));
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    {
      $set: {
        webhook_health: {
          checked_at: new Date(),
          healthy: problems.length === 0,
          problems,
        },
      },
    },
  );
  integrationLog("woocommerce.webhook_registration_succeeded", {
    store_id: connectedStoreId,
    registered_topics: WOO_WEBHOOK_TOPICS.length,
  });
}
