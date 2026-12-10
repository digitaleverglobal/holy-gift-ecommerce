import "server-only";
import mongoose from "mongoose";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  dispatchPendingIntegrationJobs,
  enqueueIntegrationJob,
} from "@/integrations/core/jobQueue";

export type FulfillmentTrigger =
  | "steadfast_webhook"
  | "steadfast_sync"
  | "pathao_webhook"
  | "manual_status_update";

interface FulfillmentRequestInput {
  orderId: mongoose.Types.ObjectId | string;
  trigger: FulfillmentTrigger;
}

async function storeFulfillmentRequest(
  input: FulfillmentRequestInput,
  session: mongoose.ClientSession,
) {
  const order = await OrderModel.findById(input.orderId)
    .select(
      "source_channel connected_store_id external_order_id outbound_fulfillment_status",
    )
    .session(session);
  if (
    !order ||
    !["shopify", "woocommerce"].includes(order.source_channel || "") ||
    !order.connected_store_id ||
    !order.external_order_id ||
    order.outbound_fulfillment_status === "succeeded"
  ) {
    return null;
  }

  const requestedAt = new Date();
  await OrderModel.updateOne(
    {
      _id: order._id,
      outbound_fulfillment_status: { $ne: "succeeded" },
    },
    {
      $set: {
        outbound_fulfillment_status: "pending",
        outbound_fulfillment_trigger: input.trigger,
        outbound_fulfillment_requested_at: requestedAt,
      },
      $unset: { outbound_fulfillment_error: 1 },
    },
    { session },
  );

  await enqueueIntegrationJob({
    connectedStoreId: order.connected_store_id,
    jobType: "order_fulfillment",
    idempotencyKey: `fulfillment:${order.connected_store_id}:${order.external_order_id}:delivered-v1`,
    priority: 100,
    payload: { orderId: order._id.toString(), trigger: input.trigger },
    session,
  });
  return true;
}

export async function requestExternalOrderFulfillment(
  input: FulfillmentRequestInput,
) {
  const session = await mongoose.startSession();
  let requested = false;
  try {
    await session.withTransaction(async () => {
      requested = Boolean(await storeFulfillmentRequest(input, session));
    });
  } finally {
    await session.endSession();
  }
  if (requested) await dispatchPendingIntegrationJobs(25);
  return requested;
}
