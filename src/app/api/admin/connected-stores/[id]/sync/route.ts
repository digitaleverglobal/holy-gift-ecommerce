import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { getServerAuthSession } from "@/lib/authOptions";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json({ success: false }, { status: 401 });
  }
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ success: false, message: "Invalid store ID" }, { status: 400 });
  }
  await connectToDatabase();
  const store = await ConnectedStoreModel.findOne({
    _id: id,
    platform: { $in: ["woocommerce", "shopify"] },
    status: { $nin: ["connecting", "disconnected", "auth_error"] },
  });
  if (!store) return NextResponse.json({ success: false }, { status: 404 });
  const runId = randomUUID();
  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    jobType:
      store.platform === "shopify"
        ? "shopify_catalog_full_sync"
        : "woocommerce_catalog_full_sync",
    idempotencyKey: `${store.platform}:manual-products:${store._id}:${runId}`,
    priority: 50,
  });
  return NextResponse.json(
    { success: true, data: { run_id: runId, resource: "products" } },
    { status: 202 },
  );
}
