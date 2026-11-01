import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import { orderBackfillRequestSchema } from "@/features/admin/integrations/validation/orderBackfill.validation";
import { enqueueIntegrationJob } from "@/integrations/core/jobQueue";
import { resolveBackfillWindow } from "@/integrations/woocommerce/orderRecoveryLogic";
import { getServerAuthSession } from "@/lib/authOptions";

// A queued/running run older than this is treated as abandoned (worker died)
const STALE_RUN_MS = 2 * 60 * 60 * 1000;

/** Queue a re-import of WooCommerce orders created in [from, to]. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid store ID" },
      { status: 400 },
    );
  }
  const parsed = orderBackfillRequestSchema.safeParse(
    await request.json().catch(() => ({})),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "A start date is required" },
      { status: 400 },
    );
  }
  let window: { from: Date; to: Date };
  try {
    window = resolveBackfillWindow(parsed.data.from, parsed.data.to);
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Invalid date range",
      },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const runId = randomUUID();
  const now = new Date();
  // Claim the run atomically so two clicks cannot start two backfills
  const store = await ConnectedStoreModel.findOneAndUpdate(
    {
      _id: id,
      platform: "woocommerce",
      status: { $nin: ["connecting", "disconnected", "auth_error"] },
      $or: [
        { "last_order_backfill.status": { $nin: ["queued", "running"] } },
        {
          "last_order_backfill.queued_at": {
            $lt: new Date(now.getTime() - STALE_RUN_MS),
          },
        },
      ],
    },
    {
      $set: {
        last_order_backfill: {
          run_id: runId,
          status: "queued",
          from: window.from,
          to: window.to,
          requested_by: mongoose.isValidObjectId(session.user._id)
            ? session.user._id
            : undefined,
          queued_at: now,
          fetched: 0,
          created: 0,
          updated: 0,
          skipped: 0,
          ignored_inactive_products: 0,
          failed: 0,
          failures: [],
        },
      },
    },
    { new: true },
  ).lean();

  if (!store) {
    const exists = await ConnectedStoreModel.exists({
      _id: id,
      platform: "woocommerce",
    });
    return NextResponse.json(
      {
        success: false,
        message: exists
          ? "A backfill is already running for this store, or the store is not connected"
          : "WooCommerce store not found",
      },
      { status: exists ? 409 : 404 },
    );
  }

  await enqueueIntegrationJob({
    connectedStoreId: store._id,
    jobType: "woocommerce_order_backfill",
    idempotencyKey: `woocommerce:order-backfill:${store._id}:${runId}`,
    priority: 40,
    payload: {
      run_id: runId,
      from: window.from.toISOString(),
      to: window.to.toISOString(),
    },
  });
  await invalidateConnectedStoresCache();
  return NextResponse.json(
    {
      success: true,
      message: "Order backfill has been queued",
      data: { run_id: runId },
    },
    { status: 202 },
  );
}
