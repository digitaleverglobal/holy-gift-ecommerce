/**
 * Shared run for the Steadfast status sync. Called from two places:
 * - the BullMQ worker (every 15 minutes, src/workers/steadfastStatusSyncWorker.ts)
 * - the manual cron route (POST /api/admin/orders/courier-sync/scheduled)
 *
 * Only one run may be active at a time. Overlapping runs would pick the same
 * orders (steadfast_checked_at is written at the end) and double the calls made
 * with the account key, which is how Steadfast locks the key out.
 */

import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { STEADFAST_OPEN_STATUSES } from "@/lib/delivery/steadfastStatus";
import {
  COURIER_SYNC_MAX_ORDERS,
  STEADFAST_AUTH_STOP,
  STEADFAST_RATE_LIMITED,
  syncOrdersWithCourier,
} from "@/lib/services/courierStatusSync";

export const STEADFAST_SYNC_DEFAULT_BATCH = 100;
// An order is checked again only after this many hours.
const RECHECK_AFTER_HOURS = 6;

// Longer than a full run (up to 200 orders at ~0.5 s pacing plus API time), so
// a live run is never taken over. A run that crashes frees the lock when it
// expires.
const LOCK_ID = "steadfast-status-sync";
const LOCK_TTL_MS = 15 * 60_000;

export function clampBatchSize(value: unknown): number {
  const requested = Number(value);
  return Number.isFinite(requested) && requested > 0
    ? Math.min(Math.floor(requested), COURIER_SYNC_MAX_ORDERS)
    : STEADFAST_SYNC_DEFAULT_BATCH;
}

/**
 * Takes the run lock atomically. The upsert either takes over an expired lock
 * or inserts the document; if a live lock exists the insert fails with a
 * duplicate key error and the run is refused.
 */
export async function acquireRunLock(token: string): Promise<boolean> {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Database not connected");
  const now = new Date();
  try {
    await db.collection("job_locks").updateOne(
      { _id: LOCK_ID as never, expires_at: { $lt: now } },
      {
        $set: {
          token,
          expires_at: new Date(now.getTime() + LOCK_TTL_MS),
        },
      },
      { upsert: true }
    );
    return true;
  } catch (error: any) {
    if (error?.code === 11000) return false;
    throw error;
  }
}

export async function releaseRunLock(token: string): Promise<void> {
  const db = mongoose.connection.db;
  if (!db) return;
  // Only the holder of this token may release it
  await db
    .collection("job_locks")
    .updateOne(
      { _id: LOCK_ID as never, token },
      { $set: { expires_at: new Date(0) } }
    );
}

export interface SteadfastSyncData {
  mode: "dry_run" | "full";
  checked: number;
  failed: number;
  stopped_by: string | null;
}

export type SteadfastSyncOutcome =
  | { kind: "locked" }
  | { kind: "done"; message: string; data: SteadfastSyncData };

export async function runSteadfastStatusSync(options: {
  batchSize: number;
  dryRun: boolean;
}): Promise<SteadfastSyncOutcome> {
  await connectToDatabase();

  const token = randomUUID();
  if (!(await acquireRunLock(token))) return { kind: "locked" };

  try {
    return await runBatch(options.batchSize, options.dryRun);
  } finally {
    await releaseRunLock(token).catch((error) =>
      console.error("[steadfast-sync] lock release failed:", error)
    );
  }
}

async function runBatch(
  batchSize: number,
  dryRun: boolean
): Promise<SteadfastSyncOutcome> {
  const now = new Date();
  const recheckBefore = new Date(now.getTime() - RECHECK_AFTER_HOURS * 3600_000);

  // The sync only checks a parcel with the account that booked it
  // (requireKnownAccount). Orders without one are skipped every run and,
  // being skipped, never marked. They sort first and would block the rest.
  const dueFilter = (stage: Record<string, unknown>) => ({
    steadfast_consignment_id: { $ne: null },
    steadfast_account_id: { $ne: null },
    ...stage,
    $and: [
      {
        // In-flight parcels, plus orders waiting for a cancelled parcel to come
        // back: those wait for a "returned" that would otherwise never arrive
        // if its webhook was missed.
        $or: [
          { steadfast_status: { $in: [...STEADFAST_OPEN_STATUSES] } },
          { order_status: "pending_return", steadfast_status: "cancelled" },
        ],
      },
      {
        $or: [
          { steadfast_checked_at: { $exists: false } },
          { steadfast_checked_at: null },
          { steadfast_checked_at: { $lt: recheckBefore } },
        ],
      },
    ],
  });

  // Orders still on the courier (or on hold) are checked first, so their status
  // is refreshed on time. Finished-but-open returns fill whatever is left.
  const inFlight = await OrderModel.find(
    dueFilter({ order_status: { $in: ["in_courier", "hold"] } }),
  )
    // Never-checked orders first (null sorts lowest), newest booking first, so
    // today's parcels are not queued behind the old backlog.
    .sort({ steadfast_checked_at: 1, steadfast_sent_at: -1 })
    .limit(batchSize)
    .select({ _id: 1 })
    .lean();

  const remaining = batchSize - inFlight.length;
  const others =
    remaining > 0
      ? await OrderModel.find(
          dueFilter({ order_status: { $nin: ["in_courier", "hold"] } }),
        )
          .sort({ steadfast_checked_at: 1, steadfast_sent_at: -1 })
          .limit(remaining)
          .select({ _id: 1 })
          .lean()
      : [];

  const due = [...inFlight, ...others];

  // Full mode: the order stage moves with the courier status (same rules as the
  // Steadfast webhook), so a delivered or returned parcel no longer waits for a
  // webhook that may never arrive. Delivered orders complete and move money.
  const mode = dryRun ? "dry_run" : "full";
  const ids = due.map((order) => String(order._id));
  if (ids.length === 0) {
    return {
      kind: "done",
      message: "No Steadfast orders due for a status check",
      data: { mode, checked: 0, failed: 0, stopped_by: null },
    };
  }

  const { results } = await syncOrdersWithCourier(ids, {
    mode,
    requireKnownAccount: true,
    delayMs: 500,
  });

  const failed = results.filter((r) => r.error);
  const stoppedBy =
    failed.find(
      (r) => r.error === STEADFAST_AUTH_STOP || r.error === STEADFAST_RATE_LIMITED
    )?.error ?? null;

  // Every order that was actually attempted is marked as checked, including
  // per-order failures and the 401 that stopped the run. If they were not
  // marked, they would stay at the front of the queue and block newer orders:
  // the 401 order would halt every run at the same parcel. Orders skipped by a
  // global stop were not attempted, so they are left unmarked for the next run.
  // A 429 is left unmarked too, so it is retried once the limit has cleared.
  const attemptedIds = results
    // Orders skipped because of a global stop were never tried; the others
    // (e.g. no usable booking account) must be marked, or they stay at the
    // front of the queue and block every run.
    .filter(
      (r) =>
        r.skipped !== STEADFAST_AUTH_STOP &&
        r.skipped !== STEADFAST_RATE_LIMITED &&
        r.error !== STEADFAST_RATE_LIMITED
    )
    .map((r) => r.orderId);
  if (!dryRun && attemptedIds.length > 0) {
    await OrderModel.updateMany(
      { _id: { $in: attemptedIds } },
      { $set: { steadfast_checked_at: new Date() } }
    );
  }
  // Failures are recorded on the order so they can be seen and counted. The
  // order is still marked as attempted above, so it rotates like the rest.
  // A successful check clears the previous error.
  if (!dryRun) {
    const now = new Date();
    const failedOrders = results.filter((r) => r.error && r.error !== STEADFAST_RATE_LIMITED);
    for (const r of failedOrders) {
      await OrderModel.updateOne(
        { _id: r.orderId },
        { $set: { steadfast_sync_error: r.error, steadfast_sync_error_at: now } }
      );
    }
    const okIds = results.filter((r) => !r.error && !r.skipped).map((r) => r.orderId);
    if (okIds.length > 0) {
      await OrderModel.updateMany(
        { _id: { $in: okIds } },
        { $unset: { steadfast_sync_error: "", steadfast_sync_error_at: "" } }
      );
    }
  }
  const checkedIds = results.filter((r) => !r.error && !r.skipped).map((r) => r.orderId);

  return {
    kind: "done",
    message: stoppedBy
      ? `Stopped early: ${stoppedBy}`
      : `Checked ${results.length} orders`,
    data: {
      mode,
      checked: checkedIds.length,
      failed: failed.length,
      stopped_by: stoppedBy,
    },
  };
}
