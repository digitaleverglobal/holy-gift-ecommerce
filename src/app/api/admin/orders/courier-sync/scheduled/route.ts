/**
 * ═══════════════════════════════════════════════════════════════
 * SCHEDULED STEADFAST STATUS SYNC (manual / external trigger)
 * ═══════════════════════════════════════════════════════════════
 *
 * POST /api/admin/orders/courier-sync/scheduled
 *   Header: x-cron-api-key: <CRON_API_KEY>
 *   Body (optional): { "batch_size": 100, "dry_run": false }
 *
 * Production runs this sync on a 15-minute schedule inside the integration
 * worker (src/workers/steadfastStatusSyncWorker.ts). This route runs the same
 * job on demand. Both share one lock, so they never run at the same time.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  clampBatchSize,
  runSteadfastStatusSync,
} from "@/lib/services/steadfastStatusSync";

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

  const outcome = await runSteadfastStatusSync({
    batchSize: clampBatchSize(body.batch_size),
    dryRun: body.dry_run === true,
  });

  if (outcome.kind === "locked") {
    return NextResponse.json(
      {
        status: "error",
        message: "Another Steadfast status sync is already running",
      },
      { status: 409 }
    );
  }

  return NextResponse.json({
    status: "success",
    message: outcome.message,
    data: outcome.data,
  });
}
