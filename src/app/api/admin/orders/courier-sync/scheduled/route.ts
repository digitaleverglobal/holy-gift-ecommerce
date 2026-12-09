/**
 * ═══════════════════════════════════════════════════════════════
 * SCHEDULED STEADFAST STATUS SYNC
 * ═══════════════════════════════════════════════════════════════
 *
 * POST /api/admin/orders/courier-sync/scheduled
 *   Header: x-cron-api-key: <CRON_API_KEY>
 *   Body (optional): { "batch_size": 100, "dry_run": false }
 *
 * Re-reads the live Steadfast status of orders that are still
 * in_review or pending, for the cases where the webhook missed an event.
 * Runs in status_only mode: only the courier status changes, never the
 * order status, money or fulfillment.
 *
 * Orders are picked oldest-checked first and marked with
 * steadfast_checked_at, so each run moves on to the next orders
 * instead of re-checking the same batch.
 */

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import {
  COURIER_SYNC_MAX_ORDERS,
  STEADFAST_AUTH_STOP,
  STEADFAST_RATE_LIMITED,
  syncOrdersWithCourier,
} from "@/lib/services/courierStatusSync";

const DEFAULT_BATCH_SIZE = 100;
// An order is checked again only after this many hours.
const RECHECK_AFTER_HOURS = 6;

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.CRON_API_KEY;
  // Fail closed: without a configured key nobody can run the job.
  if (!expected) return false;
  return request.headers.get("x-cron-api-key") === expected;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { status: "error", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    batch_size?: unknown;
    dry_run?: unknown;
  };
  const requested = Number(body.batch_size);
  const batchSize =
    Number.isFinite(requested) && requested > 0
      ? Math.min(Math.floor(requested), COURIER_SYNC_MAX_ORDERS)
      : DEFAULT_BATCH_SIZE;
  const dryRun = body.dry_run === true;

  await connectToDatabase();

  const now = new Date();
  const recheckBefore = new Date(now.getTime() - RECHECK_AFTER_HOURS * 3600_000);

  const due = await OrderModel.find({
    steadfast_consignment_id: { $ne: null },
    steadfast_status: { $in: ["in_review", "pending"] },
    $or: [
      { steadfast_checked_at: { $exists: false } },
      { steadfast_checked_at: null },
      { steadfast_checked_at: { $lt: recheckBefore } },
    ],
  })
    .sort({ steadfast_checked_at: 1, steadfast_sent_at: 1 })
    .limit(batchSize)
    .select({ _id: 1 })
    .lean();

  const ids = due.map((order) => String(order._id));
  if (ids.length === 0) {
    return NextResponse.json({
      status: "success",
      message: "No Steadfast orders due for a status check",
      data: { checked: 0 },
    });
  }

  const { results } = await syncOrdersWithCourier(ids, {
    mode: dryRun ? "dry_run" : "status_only",
    requireKnownAccount: true,
    delayMs: 500,
  });

  // Only orders whose live status was read successfully are marked as
  // checked. Failed ones stay at the front of the queue for the next run.
  const checkedIds = results.filter((r) => !r.error).map((r) => r.orderId);
  if (!dryRun && checkedIds.length > 0) {
    await OrderModel.updateMany(
      { _id: { $in: checkedIds } },
      { $set: { steadfast_checked_at: new Date() } }
    );
  }

  const failed = results.filter((r) => r.error);
  const stoppedBy = failed.find(
    (r) => r.error === STEADFAST_AUTH_STOP || r.error === STEADFAST_RATE_LIMITED
  )?.error;

  return NextResponse.json({
    status: "success",
    message: stoppedBy
      ? `Stopped early: ${stoppedBy}`
      : `Checked ${results.length} orders`,
    data: {
      mode: dryRun ? "dry_run" : "status_only",
      checked: checkedIds.length,
      failed: failed.length,
      stopped_by: stoppedBy ?? null,
    },
  });
}
