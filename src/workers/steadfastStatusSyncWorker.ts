import { Job, Queue, Worker } from "bullmq";
import { integrationQueuePrefix } from "@/integrations/core/jobQueue";
import {
  createWorkerRedis,
  getQueueRedis,
} from "@/integrations/core/redis";
import {
  integrationErrorContext,
  integrationLog,
} from "@/integrations/core/logger";
import {
  runSteadfastStatusSync,
  STEADFAST_SYNC_DEFAULT_BATCH,
} from "@/lib/services/steadfastStatusSync";
import {
  runSteadfastStageSync,
  STAGE_DEFAULT_BATCH,
} from "@/lib/services/steadfastStageSync";

// Its own queue, so it never mixes with the order integration jobs
export const STEADFAST_SYNC_QUEUE = "steadfast-status-sync";
const SCHEDULER_ID = "steadfast-status-sync-15m";
const EVERY_MS = 15 * 60_000;
// Automatic stage moves are limited to recent orders, and only run when enabled
const STAGE_AUTO_WITHIN_DAYS = 14;

async function processSyncJob(_job: Job) {
  const outcome = await runSteadfastStatusSync({
    batchSize: STEADFAST_SYNC_DEFAULT_BATCH,
    dryRun: false,
  });
  if (outcome.kind === "locked") {
    // A manual run from the cron route holds the lock; skip this tick
    integrationLog("steadfast_sync.skipped", { reason: "already running" });
    return;
  }
  integrationLog("steadfast_sync.done", {
    message: outcome.message,
    ...outcome.data,
  });

  // Moves money, so it stays off unless explicitly enabled on the server
  if (process.env.STEADFAST_STAGE_AUTO !== "true") return;
  const stage = await runSteadfastStageSync({
    batchSize: STAGE_DEFAULT_BATCH,
    dryRun: false,
    fulfillment: true,
    sentWithinDays: STAGE_AUTO_WITHIN_DAYS,
  });
  if (stage.kind === "locked") {
    integrationLog("steadfast_stage.skipped", { reason: "already running" });
    return;
  }
  integrationLog("steadfast_stage.done", {
    message: stage.message,
    total_matching: stage.data.total_matching,
    in_batch: stage.data.in_batch,
    applied: stage.data.applied,
    skipped: stage.data.skipped,
    completes: stage.data.completes,
    cod_to_complete: stage.data.cod_to_complete,
  });
}

export async function startSteadfastStatusSyncWorker() {
  const prefix = integrationQueuePrefix();
  integrationLog("steadfast_sync.starting", {
    queue: STEADFAST_SYNC_QUEUE,
    every_ms: EVERY_MS,
  });

  const queue = new Queue(STEADFAST_SYNC_QUEUE, {
    connection: getQueueRedis(),
    prefix,
  });
  queue.on("error", (error) =>
    integrationLog(
      "steadfast_sync.queue_error",
      integrationErrorContext(error),
      "error"
    )
  );

  // Upsert, so restarting the worker never adds a second schedule.
  // immediately: the first run starts now instead of after 15 minutes.
  await queue.upsertJobScheduler(
    SCHEDULER_ID,
    { every: EVERY_MS, immediately: true },
    {
      name: "sync",
      data: {},
      // No retries: a failed run would only repeat the same Steadfast calls
      // and add to the failure count that locks the key out.
      opts: { attempts: 1, removeOnComplete: { count: 200 }, removeOnFail: { count: 200 } },
    }
  );

  const connection = createWorkerRedis();
  const worker = new Worker(STEADFAST_SYNC_QUEUE, processSyncJob, {
    connection,
    prefix,
    // One run at a time in this process
    concurrency: 1,
  });
  worker.on("error", (error) =>
    integrationLog(
      "steadfast_sync.worker_error",
      integrationErrorContext(error),
      "error"
    )
  );
  worker.on("failed", (job, error) =>
    integrationLog(
      "steadfast_sync.job_failed",
      {
        queue_job_id: job?.id || "unknown",
        ...integrationErrorContext(error),
      },
      "error"
    )
  );

  const shutdown = async () => {
    integrationLog("steadfast_sync.stopping");
    await worker.close();
    await queue.close();
    await connection.quit();
    integrationLog("steadfast_sync.stopped");
  };
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());

  return worker;
}

void startSteadfastStatusSyncWorker().catch((error) => {
  integrationLog(
    "steadfast_sync.start_failed",
    integrationErrorContext(error),
    "error"
  );
  process.exitCode = 1;
});
