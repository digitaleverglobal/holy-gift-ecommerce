import "server-only";
import { sameWebhookPath } from "@/integrations/core/webhookIdentity";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { getPublicIntegrationOrigin } from "@/integrations/core/publicIntegrationOrigin";
import { integrationLog } from "@/integrations/core/logger";
import { ShopifyAdminClient } from "./client";

export const SHOPIFY_WEBHOOK_TOPICS = [
  "ORDERS_CREATE",
  "ORDERS_UPDATED",
  "ORDERS_CANCELLED",
  "PRODUCTS_CREATE",
  "PRODUCTS_UPDATE",
  "PRODUCTS_DELETE",
  "APP_UNINSTALLED",
] as const;

interface SubscriptionNode {
  id: string;
  topic: string;
  endpoint?: { __typename?: string; callbackUrl?: string } | null;
}

export async function registerShopifyWebhooks(connectedStoreId: string) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "shopify",
  }).select("+public_webhook_key normalized_url");
  if (!store) throw new Error("Connected Shopify store not found");
  const callbackUrl = `${getPublicIntegrationOrigin()}/api/integrations/shopify/webhooks/${store.public_webhook_key}`;
  const client = new ShopifyAdminClient(connectedStoreId, store.normalized_url);
  const subscriptions: SubscriptionNode[] = [];
  let after: string | null = null;
  do {
    const current: {
      webhookSubscriptions: {
        nodes: SubscriptionNode[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    } = await client.request(`query ShopifyWebhooks($after: String) {
      webhookSubscriptions(first: 250, after: $after) {
        nodes {
          id topic
          endpoint { __typename ... on WebhookHttpEndpoint { callbackUrl } }
        }
        pageInfo { hasNextPage endCursor }
      }
    }`, { after });
    subscriptions.push(...current.webhookSubscriptions.nodes);
    after = current.webhookSubscriptions.pageInfo.hasNextPage
      ? current.webhookSubscriptions.pageInfo.endCursor
      : null;
  } while (after);

  for (const topic of SHOPIFY_WEBHOOK_TOPICS) {
    const local = await StoreWebhookModel.findOne({
      connected_store_id: store._id,
      topic,
    });
    let remote = subscriptions.find(
      (subscription) =>
        subscription.topic === topic &&
        (subscription.endpoint?.callbackUrl === callbackUrl ||
          subscription.id === local?.external_webhook_id ||
          sameWebhookPath(subscription.endpoint?.callbackUrl, callbackUrl)),
    );
    if (remote && remote.endpoint?.callbackUrl !== callbackUrl) {
      const updated = await client.request<{
        webhookSubscriptionUpdate: {
          webhookSubscription?: SubscriptionNode | null;
          userErrors: Array<{ message: string }>;
        };
      }>(`mutation UpdateShopifyWebhook($id: ID!, $subscription: WebhookSubscriptionInput!) {
        webhookSubscriptionUpdate(id: $id, webhookSubscription: $subscription) {
          webhookSubscription { id topic endpoint { __typename ... on WebhookHttpEndpoint { callbackUrl } } }
          userErrors { field message }
        }
      }`, { id: remote.id, subscription: { callbackUrl, format: "JSON" } });
      if (updated.webhookSubscriptionUpdate.userErrors.length) {
        throw new Error(
          updated.webhookSubscriptionUpdate.userErrors
            .map((error) => error.message)
            .join("; "),
        );
      }
      remote = updated.webhookSubscriptionUpdate.webhookSubscription || undefined;
      if (!remote) throw new Error(`Shopify did not update the ${topic} webhook`);
    }
    if (!remote) {
      const created = await client.request<{
        webhookSubscriptionCreate: {
          webhookSubscription?: SubscriptionNode | null;
          userErrors: Array<{ message: string }>;
        };
      }>(
        `mutation CreateShopifyWebhook(
          $topic: WebhookSubscriptionTopic!,
          $subscription: WebhookSubscriptionInput!
        ) {
          webhookSubscriptionCreate(topic: $topic, webhookSubscription: $subscription) {
            webhookSubscription { id topic endpoint { __typename ... on WebhookHttpEndpoint { callbackUrl } } }
            userErrors { field message }
          }
        }`,
        {
          topic,
          subscription: { callbackUrl, format: "JSON" },
        },
      );
      if (created.webhookSubscriptionCreate.userErrors.length) {
        throw new Error(
          created.webhookSubscriptionCreate.userErrors
            .map((error) => error.message)
            .join("; "),
        );
      }
      remote =
        created.webhookSubscriptionCreate.webhookSubscription || undefined;
    }
    if (!remote) throw new Error(`Shopify did not create the ${topic} webhook`);
    await StoreWebhookModel.findOneAndUpdate(
      { connected_store_id: store._id, topic },
      {
        $set: {
          external_webhook_id: remote.id,
          delivery_url: callbackUrl,
          status: "active",
          last_verified_at: new Date(),
        },
        $unset: { secret: 1 },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  integrationLog("shopify.webhook_registration_succeeded", {
    store_id: connectedStoreId,
    registered_topics: SHOPIFY_WEBHOOK_TOPICS.length,
  });
}

export async function deleteShopifyWebhooks(connectedStoreId: string) {
  const store =
    await ConnectedStoreModel.findById(connectedStoreId).select(
      "normalized_url",
    );
  if (!store) return { deleted: 0, failed: 0 };
  const records = await StoreWebhookModel.find({
    connected_store_id: connectedStoreId,
  }).select("external_webhook_id");
  const client = new ShopifyAdminClient(connectedStoreId, store.normalized_url);
  let deleted = 0;
  let failed = 0;
  for (const record of records) {
    try {
      const result = await client.request<{
        webhookSubscriptionDelete: {
          deletedWebhookSubscriptionId?: string;
          userErrors: Array<{ message: string }>;
        };
      }>(
        `mutation DeleteShopifyWebhook($id: ID!) {
          webhookSubscriptionDelete(id: $id) {
            deletedWebhookSubscriptionId
            userErrors { field message }
          }
        }`,
        { id: record.external_webhook_id },
      );
      if (result.webhookSubscriptionDelete.userErrors.length) failed++;
      else deleted++;
    } catch {
      failed++;
    }
  }
  return { deleted, failed };
}
