import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { checkWooWebhookHealth } from "@/integrations/woocommerce/webhookHealth";
import { getServerAuthSession } from "@/lib/authOptions";

async function authorize(context: { params: Promise<{ id: string }> }) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return {
      error: NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      ),
    };
  }
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return {
      error: NextResponse.json(
        { success: false, message: "Invalid store ID" },
        { status: 400 },
      ),
    };
  }
  await connectToDatabase();
  const store = await ConnectedStoreModel.findOne({
    _id: id,
    platform: "woocommerce",
    status: { $nin: ["connecting", "disconnected", "auth_error"] },
  })
    .select("_id")
    .lean();
  if (!store) {
    return {
      error: NextResponse.json(
        { success: false, message: "Connected WooCommerce store not found" },
        { status: 404 },
      ),
    };
  }
  return { store };
}

/** Live check of our webhooks against the store's own webhook list. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await authorize(context);
  if (auth.error) return auth.error;
  try {
    const result = await checkWooWebhookHealth(auth.store._id.toString());
    await invalidateConnectedStoresCache();
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    await invalidateConnectedStoresCache();
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? `Could not check webhooks: ${error.message}`
            : "Could not check webhooks",
      },
      { status: 502 },
    );
  }
}

/** Repair: re-register every webhook as active (rotates their secrets). */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await authorize(context);
  if (auth.error) return auth.error;
  await enqueueIntegrationJob({
    connectedStoreId: auth.store._id,
    jobType: "woocommerce_register_webhooks",
    idempotencyKey: `woocommerce:repair-webhooks:${auth.store._id}:${randomUUID()}`,
    priority: 90,
  });
  await ConnectedStoreModel.updateOne(
    { _id: auth.store._id },
    { $set: { "webhook_health.repair_queued_at": new Date() } },
  );
  await invalidateConnectedStoresCache();
  return NextResponse.json(
    { success: true, message: "Webhook repair has been queued" },
    { status: 202 },
  );
}
