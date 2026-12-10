/**
 * ═══════════════════════════════════════════════════════════════
 * STEADFAST ORDER-STAGE SYNC (manual, dry run by default)
 * ═══════════════════════════════════════════════════════════════
 *
 * POST /api/admin/orders/courier-sync/stage
 *   Header: x-cron-api-key: <CRON_API_KEY>
 *   Body (all optional):
 *     { "dry_run": true,        // default true: nothing is written
 *       "batch_size": 100,      // max 5000
 *       "fulfillment": false }  // default false: no Shopify/WooCommerce push
 *
 * Moves orders whose courier outcome is confirmed but whose order is still
 * in_courier or pending_return (a missed webhook). Moves money, so review the
 * dry run first. Set "dry_run": false only after that review.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  runSteadfastStageSync,
  STAGE_DEFAULT_BATCH,
  STAGE_MAX_BATCH,
} from "@/lib/services/steadfastStageSync";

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
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    dry_run?: unknown;
    batch_size?: unknown;
    fulfillment?: unknown;
  };
  const requested = Number(body.batch_size);
  const batchSize =
    Number.isFinite(requested) && requested > 0
      ? Math.min(Math.floor(requested), STAGE_MAX_BATCH)
      : STAGE_DEFAULT_BATCH;

  const outcome = await runSteadfastStageSync({
    batchSize,
    // Only an explicit false writes; anything else stays a dry run
    dryRun: body.dry_run !== false,
    fulfillment: body.fulfillment === true,
  });

  if (outcome.kind === "locked") {
    return NextResponse.json(
      {
        status: "error",
        message: "Another Steadfast sync is already running",
      },
      { status: 409 },
    );
  }

  return NextResponse.json({
    status: "success",
    message: outcome.message,
    data: outcome.data,
  });
}
