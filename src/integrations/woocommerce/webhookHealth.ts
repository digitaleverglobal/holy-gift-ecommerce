import "server-only";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { integrationLog } from "@/integrations/core/logger";
import { loadWooCredentials } from "./credentials";
import { WooCommerceClient } from "./client";
import { createNotification } from "@/features/admin/notifications/server/notification-service";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  evaluateWooWebhookHealth,
  orderTopicProblems,
  orderWebhookTransition,
  type WooWebhookHealthResult,
} from "./orderRecoveryLogic";
import {
  listRemoteWooWebhooks,
  WOO_WEBHOOK_TOPICS,
  wooWebhookDeliveryUrl,
} from "./webhookRegistration";

async function notifyOnTransition(input: {
  storeId: string;
  storeName: string;
  previousProblems?: Array<{ topic: string }>;
  result: WooWebhookHealthResult;
}) {
  const transition = orderWebhookTransition(
    input.previousProblems,
    input.result.problems,
  );
  if (!transition) return;
  const topics = orderTopicProblems(input.result.problems)
    .map((problem) => problem.topic)
    .join(", ");
  try {
    await createNotification({
      type:
        transition === "down"
          ? "woocommerce_webhook_down"
          : "woocommerce_webhook_recovered",
      title:
        transition === "down"
          ? `${input.storeName}: orders are not syncing`
          : `${input.storeName}: order sync restored`,
      message:
        transition === "down"
          ? `WooCommerce turned off ${topics}. New orders will not reach the panel until the webhooks are repaired; then import the missed orders.`
          : "WooCommerce order webhooks are active again. Import any orders missed while they were off.",
      link: "/admin/settings/commerce",
      requiredPermission: PERMISSIONS.SETTINGS.GENERAL,
      entityType: "ConnectedStore",
      entityId: input.storeId,
    });
  } catch (error) {
    // The health result is already saved; a lost notification must not fail it
    integrationLog(
      "woocommerce.webhook_health_notify_failed",
      {
        store_id: input.storeId,
        error: error instanceof Error ? error.message : String(error),
      },
      "warn",
    );
  }
}

/**
 * Ask WooCommerce for the live status of our webhooks. Woo silently disables
 * a webhook after repeated failed deliveries, and from then on orders simply
 * stop arriving — this is the only way to notice it from our side.
 */
export async function checkWooWebhookHealth(
  connectedStoreId: string,
): Promise<WooWebhookHealthResult> {
  const store = await ConnectedStoreModel.findById(connectedStoreId).select(
    "+public_webhook_key normalized_url platform display_name webhook_health",
  );
  if (!store || store.platform !== "woocommerce") {
    throw new Error("WooCommerce store not found");
  }

  try {
    const client = new WooCommerceClient(
      store.normalized_url,
      await loadWooCredentials(connectedStoreId),
    );
    const [remote, local] = await Promise.all([
      listRemoteWooWebhooks(client),
      StoreWebhookModel.find({ connected_store_id: store._id })
        .select("topic external_webhook_id")
        .lean(),
    ]);
    const result = evaluateWooWebhookHealth({
      topics: WOO_WEBHOOK_TOPICS,
      local,
      remote,
      expectedDeliveryUrl: wooWebhookDeliveryUrl(store.public_webhook_key),
    });

    const checkedAt = new Date();
    await Promise.all(
      result.items.map((item) =>
        StoreWebhookModel.updateOne(
          { connected_store_id: store._id, topic: item.topic },
          {
            $set: {
              // url_mismatch is still an active Woo webhook
              status: item.state === "url_mismatch" ? "active" : item.state,
              last_verified_at: checkedAt,
            },
          },
        ),
      ),
    );
    await ConnectedStoreModel.updateOne(
      { _id: store._id },
      {
        $set: {
          webhook_health: {
            checked_at: checkedAt,
            healthy: result.healthy,
            problems: result.problems.map(({ topic, state }) => ({
              topic,
              state,
            })),
          },
        },
      },
    );
    await notifyOnTransition({
      storeId: connectedStoreId,
      storeName: store.display_name,
      previousProblems: store.webhook_health?.problems,
      result,
    });
    integrationLog(
      "woocommerce.webhook_health_checked",
      {
        store_id: connectedStoreId,
        healthy: result.healthy,
        problems: result.problems.map((p) => `${p.topic}:${p.state}`).join(","),
      },
      result.healthy ? "info" : "warn",
    );
    return result;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to reach WooCommerce";
    await ConnectedStoreModel.updateOne(
      { _id: store._id },
      {
        $set: {
          "webhook_health.checked_at": new Date(),
          "webhook_health.error_message": message.slice(0, 1000),
        },
      },
    );
    throw error;
  }
}
