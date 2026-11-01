import { Job, Worker } from "bullmq";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import {
  IntegrationJobModel,
  type IIntegrationJob,
} from "@/features/admin/integrations/schema/integrationJob.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import {
  closeIntegrationQueue,
  dispatchPendingIntegrationJobs,
  INTEGRATION_QUEUE_NAME,
  integrationQueuePrefix,
  recoverOrphanedQueuedIntegrationJobs,
  type IntegrationQueueJobData,
} from "@/integrations/core/jobQueue";
import {
  closeSharedRedisConnections,
  createWorkerRedis,
} from "@/integrations/core/redis";
import {
  integrationErrorContext,
  integrationLog,
} from "@/integrations/core/logger";
import { processWooIntegrationJob } from "@/integrations/woocommerce/jobProcessor";
import { processShopifyIntegrationJob } from "@/integrations/shopify/jobProcessor";
import { processOrderFulfillmentJob } from "@/integrations/fulfillment/jobProcessor";

async function recordStoreFailure(
  record: IIntegrationJob | null,
  error: unknown,
) {
  if (
    !record ||
    record.job_type === "woocommerce_webhook_event" ||
    record.job_type === "shopify_webhook_event" ||
    record.job_type === "order_fulfillment" ||
    // A backfill reports its own outcome on last_order_backfill
    record.job_type === "woocommerce_order_backfill"
  ) return;
  const message =
    error instanceof Error ? error.message : "Unknown integration error";
  const set: Record<string, unknown> = {
    status:
      record.job_type === "woocommerce_validate_connection"
        || record.job_type === "shopify_validate_connection"
        ? "auth_error"
        : "sync_error",
    last_error_code: error instanceof Error ? error.name : "integration_error",
    last_error_message: message.slice(0, 1000),
  };
  if (
    record.job_type === "woocommerce_catalog_full_sync" ||
    record.job_type === "shopify_catalog_full_sync"
  ) {
    set["initial_sync.products"] = "failed";
  }
  await ConnectedStoreModel.updateOne(
    { _id: record.connected_store_id },
    { $set: set },
  );
}

async function processQueueJob(
  job: Job<IntegrationQueueJobData, void, string>,
) {
  const startedAt = Date.now();
  integrationLog("worker.job_received", {
    queue_job_id: job.id,
    integration_job_id: job.data.integrationJobId,
    bullmq_attempt: job.attemptsMade + 1,
  });
  const record = await IntegrationJobModel.findById(job.data.integrationJobId);
  // The store-removal cascade deletes its Mongo outbox records and separately
  // removes waiting BullMQ jobs. A fetched job may outlive that transaction.
  if (!record) {
    integrationLog(
      "worker.job_skipped_missing_outbox",
      {
        queue_job_id: job.id,
        integration_job_id: job.data.integrationJobId,
      },
      "warn",
    );
    return;
  }
  if (record.status === "succeeded") {
    integrationLog("worker.job_skipped_already_succeeded", {
      queue_job_id: job.id,
      integration_job_id: record._id.toString(),
      job_type: record.job_type,
    });
    return;
  }

  const store = await ConnectedStoreModel.findById(
    record.connected_store_id,
  ).select("status");
  if (!store || store.status === "disconnected") {
    await IntegrationJobModel.updateOne(
      { _id: record._id },
      { $set: { status: "succeeded", completed_at: new Date() } },
    );
    integrationLog(
      "worker.job_skipped_inactive_store",
      {
        integration_job_id: record._id.toString(),
        store_id: record.connected_store_id.toString(),
        job_type: record.job_type,
      },
      "warn",
    );
    return;
  }

  await IntegrationJobModel.updateOne(
    { _id: record._id },
    {
      $set: {
        status: "processing",
        started_at: new Date(),
        attempt_count: job.attemptsMade + 1,
      },
      $unset: { error_code: 1, error_message: 1 },
    },
  );
  integrationLog("worker.job_started", {
    integration_job_id: record._id.toString(),
    store_id: record.connected_store_id.toString(),
    job_type: record.job_type,
    attempt: job.attemptsMade + 1,
  });

  try {
    if (record.job_type === "order_fulfillment") {
      await processOrderFulfillmentJob(record);
    } else if (record.job_type.startsWith("shopify_")) {
      await processShopifyIntegrationJob(record);
    } else {
      await processWooIntegrationJob(record);
    }
    await IntegrationJobModel.updateOne(
      { _id: record._id },
      {
        $set: { status: "succeeded", completed_at: new Date() },
        $unset: { error_code: 1, error_message: 1 },
      },
    );
    integrationLog("worker.job_succeeded", {
      integration_job_id: record._id.toString(),
      store_id: record.connected_store_id.toString(),
      job_type: record.job_type,
      duration_ms: Date.now() - startedAt,
    });
  } catch (error) {
    const attempts =
      typeof job.opts.attempts === "number" ? job.opts.attempts : 1;
    const finalAttempt = job.attemptsMade + 1 >= attempts;
    await IntegrationJobModel.updateOne(
      { _id: record._id },
      {
        $set: {
          status: finalAttempt ? "dead_letter" : "queued",
          error_code: error instanceof Error ? error.name : "integration_error",
          error_message: (error instanceof Error
            ? error.message
            : "Unknown error"
          ).slice(0, 2000),
        },
      },
    );
    if (finalAttempt && record.integration_event_id) {
      await IntegrationEventModel.updateOne(
        { _id: record.integration_event_id, status: "failed" },
        { $set: { status: "dead_letter" } },
      );
    }
    if (finalAttempt) await recordStoreFailure(record, error);
    integrationLog(
      "worker.job_failed",
      {
        integration_job_id: record._id.toString(),
        store_id: record.connected_store_id.toString(),
        job_type: record.job_type,
        attempt: job.attemptsMade + 1,
        final_attempt: finalAttempt,
        duration_ms: Date.now() - startedAt,
        ...integrationErrorContext(error),
      },
      "error",
    );
    throw error;
  } finally {
    await invalidateConnectedStoresCache();
  }
}

export async function startIntegrationWorker() {
  integrationLog("worker.starting", {
    queue: INTEGRATION_QUEUE_NAME,
    prefix: integrationQueuePrefix(),
  });
  await connectToDatabase();
  const recoveredJobs = await recoverOrphanedQueuedIntegrationJobs();
  const initiallyPublished = await dispatchPendingIntegrationJobs(500);

  const concurrency = Math.min(
    20,
    Math.max(1, Number(process.env.INTEGRATION_WORKER_CONCURRENCY || 5)),
  );
  const connection = createWorkerRedis();
  const worker = new Worker<IntegrationQueueJobData, void, string>(
    INTEGRATION_QUEUE_NAME,
    processQueueJob,
    {
      connection,
      prefix: integrationQueuePrefix(),
      concurrency,
      lockDuration: 15 * 60 * 1000,
    },
  );
  integrationLog("worker.started", {
    queue: INTEGRATION_QUEUE_NAME,
    prefix: integrationQueuePrefix(),
    concurrency,
    recovered_jobs: recoveredJobs,
    published_jobs: initiallyPublished.length,
  });

  let dispatching = false;
  const dispatchTimer = setInterval(async () => {
    if (dispatching) return;
    dispatching = true;
    try {
      await recoverOrphanedQueuedIntegrationJobs();
      await dispatchPendingIntegrationJobs(500);
    } catch (error) {
      integrationLog(
        "worker.outbox_dispatch_failed",
        integrationErrorContext(error),
        "error",
      );
    } finally {
      dispatching = false;
    }
  }, 15_000);
  dispatchTimer.unref();

  worker.on("error", (error) => {
    integrationLog(
      "worker.bullmq_error",
      integrationErrorContext(error),
      "error",
    );
  });
  worker.on("failed", (job, error) => {
    integrationLog(
      "worker.bullmq_job_failed",
      {
        queue_job_id: job?.id || "unknown",
        ...integrationErrorContext(error),
      },
      "error",
    );
  });

  const shutdown = async () => {
    integrationLog("worker.stopping");
    clearInterval(dispatchTimer);
    await worker.close();
    await closeIntegrationQueue();
    await closeSharedRedisConnections();
    await connection.quit();
    integrationLog("worker.stopped");
  };
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());

  return worker;
}

void startIntegrationWorker().catch((error) => {
  integrationLog(
    "worker.start_failed",
    integrationErrorContext(error),
    "error",
  );
  process.exitCode = 1;
});
