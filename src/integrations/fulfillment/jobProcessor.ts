import "server-only";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import type { IIntegrationJob } from "@/features/admin/integrations/schema/integrationJob.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { ShopifyAdminClient } from "@/integrations/shopify/client";
import { loadWooCredentials } from "@/integrations/woocommerce/credentials";
import type { WooOrder } from "@/integrations/woocommerce/types";
import { WooCommerceClient } from "@/integrations/woocommerce/client";

interface FulfillmentPayload {
  orderId?: string;
  trigger?: "steadfast_webhook" | "pathao_webhook" | "manual_status_update";
}

interface ShopifyFulfillmentOrder {
  id: string;
  status: string;
  lineItems: { nodes: Array<{ remainingQuantity: number }> };
}

async function fulfillShopifyOrder(input: {
  storeId: string;
  shopDomain: string;
  externalOrderId: string;
  trackingNumber?: string;
}) {
  const client = new ShopifyAdminClient(input.storeId, input.shopDomain);
  const orderGid = `gid://shopify/Order/${input.externalOrderId}`;
  const data = await client.request<{
    order: {
      id: string;
      fulfillmentOrders: { nodes: ShopifyFulfillmentOrder[] };
      fulfillments: { nodes: Array<{ id: string; status: string }> };
    } | null;
  }>(
    `query OrderForFulfillment($id: ID!) {
      order(id: $id) {
        id
        fulfillmentOrders(first: 100) {
          nodes {
            id status
            lineItems(first: 250) { nodes { remainingQuantity } }
          }
        }
        fulfillments(first: 100) { nodes { id status } }
      }
    }`,
    { id: orderGid },
  );
  if (!data.order) throw new Error("Shopify order was not found");

  const fulfillmentIds = data.order.fulfillments.nodes.map((item) => item.id);
  const remaining = data.order.fulfillmentOrders.nodes.filter(
    (fulfillmentOrder) =>
      !["CANCELLED", "CLOSED"].includes(fulfillmentOrder.status) &&
      fulfillmentOrder.lineItems.nodes.some(
        (line) => Number(line.remainingQuantity) > 0,
      ),
  );

  for (const fulfillmentOrder of remaining) {
    const result = await client.request<{
      fulfillmentCreate: {
        fulfillment?: { id: string; status: string } | null;
        userErrors: Array<{ field?: string[]; message: string }>;
      };
    }>(
      `mutation CreateFulfillment($fulfillment: FulfillmentInput!) {
        fulfillmentCreate(fulfillment: $fulfillment) {
          fulfillment { id status }
          userErrors { field message }
        }
      }`,
      {
        fulfillment: {
          lineItemsByFulfillmentOrder: [
            { fulfillmentOrderId: fulfillmentOrder.id },
          ],
          notifyCustomer: false,
          ...(input.trackingNumber
            ? {
                trackingInfo: {
                  company: "Steadfast Courier",
                  number: input.trackingNumber,
                },
              }
            : {}),
        },
      },
    );
    if (result.fulfillmentCreate.userErrors.length) {
      throw new Error(
        `Shopify fulfillment failed: ${result.fulfillmentCreate.userErrors
          .map((error) => error.message)
          .join("; ")}`,
      );
    }
    if (!result.fulfillmentCreate.fulfillment?.id) {
      throw new Error("Shopify did not return a fulfillment ID");
    }
    fulfillmentIds.push(result.fulfillmentCreate.fulfillment.id);
  }

  return [...new Set(fulfillmentIds)];
}

async function fulfillWooOrder(input: {
  storeId: string;
  storeUrl: string;
  externalOrderId: string;
  trackingNumber?: string;
}) {
  const client = new WooCommerceClient(
    input.storeUrl,
    await loadWooCredentials(input.storeId),
  );
  const current = await client.get<WooOrder>(`orders/${input.externalOrderId}`);
  if (current.data.status !== "completed") {
    await client.put<WooOrder>(`orders/${input.externalOrderId}`, {
      status: "completed",
      ...(input.trackingNumber
        ? {
            meta_data: [
              { key: "_holy_gift_tracking_provider", value: "Steadfast Courier" },
              { key: "_holy_gift_tracking_number", value: input.trackingNumber },
            ],
          }
        : {}),
    });
  }
  return [`woocommerce-order:${input.externalOrderId}`];
}

export async function processOrderFulfillmentJob(job: IIntegrationJob) {
  const payload = (job.payload || {}) as FulfillmentPayload;
  if (!payload.orderId) throw new Error("Fulfillment job has no order ID");
  const order = await OrderModel.findOne({
    _id: payload.orderId,
    connected_store_id: job.connected_store_id,
  });
  if (!order) throw new Error("Order for fulfillment was not found");
  if (order.outbound_fulfillment_status === "succeeded") return;
  if (!order.external_order_id) throw new Error("Order has no external order ID");
  if (!order.connected_store_id) throw new Error("Order has no connected store");

  const store = await ConnectedStoreModel.findById(order.connected_store_id);
  if (!store || store.status === "disconnected") {
    throw new Error("Source store is unavailable for fulfillment");
  }
  if (store.platform !== order.source_channel) {
    throw new Error("Order source does not match its connected store");
  }

  await OrderModel.updateOne(
    { _id: order._id, outbound_fulfillment_status: { $ne: "succeeded" } },
    { $set: { outbound_fulfillment_status: "processing" } },
  );
  try {
    const fulfillmentIds =
      store.platform === "shopify"
        ? await fulfillShopifyOrder({
            storeId: store._id.toString(),
            shopDomain: store.normalized_url,
            externalOrderId: order.external_order_id,
            trackingNumber: order.steadfast_tracking_code,
          })
        : await fulfillWooOrder({
            storeId: store._id.toString(),
            storeUrl: store.normalized_url,
            externalOrderId: order.external_order_id,
            trackingNumber: order.steadfast_tracking_code,
          });
    await OrderModel.updateOne(
      { _id: order._id },
      {
        $set: {
          outbound_fulfillment_status: "succeeded",
          outbound_fulfillment_synced_at: new Date(),
          external_fulfillment_ids: fulfillmentIds,
          ...(store.platform === "shopify"
            ? { shopify_fulfillment_status: "fulfilled" }
            : { woo_status: "completed" }),
        },
        $unset: { outbound_fulfillment_error: 1 },
      },
    );
  } catch (error) {
    await OrderModel.updateOne(
      { _id: order._id, outbound_fulfillment_status: { $ne: "succeeded" } },
      {
        $set: {
          outbound_fulfillment_status: "failed",
          outbound_fulfillment_error: (error instanceof Error
            ? error.message
            : "Unknown fulfillment error"
          ).slice(0, 2000),
        },
      },
    );
    throw error;
  }
}
