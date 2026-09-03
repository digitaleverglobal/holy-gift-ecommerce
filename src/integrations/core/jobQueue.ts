import mongoose from "mongoose";
import { Queue, type JobsOptions } from "bullmq";
import {
  IntegrationJobModel,
  type IntegrationJobType,
} from "@/features/admin/integrations/schema/integrationJob.schema";
import { sha256 } from "./hash";
import { integrationErrorContext, integrationLog } from "./logger";
import { getQueueRedis, redisNamespace } from "./redis";

export const INTEGRATION_QUEUE_NAME = "commerce-integrations";

export function integrationQueuePrefix() {
  return `${redisNamespace()}:bullmq`;
}

export interface IntegrationQueueJobData {
  integrationJobId: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __commerceIntegrationQueue:
    | Queue<IntegrationQueueJobData, void, string>
    | undefined;
  // eslint-disable-next-line no-var
  var __commerceIntegrationQueuePrefix: string | undefined;
}

export function getIntegrationQueue() {
  const expectedPrefix = integrationQueuePrefix();
  if (
    global.__commerceIntegrationQueue &&
    global.__commerceIntegrationQueuePrefix !== expectedPrefix
  ) {
    void global.__commerceIntegrationQueue.close().catch(() => undefined);
    global.__commerceIntegrationQueue = undefined;
  }
  if (!global.__commerceIntegrationQueue) {
    global.__commerceIntegrationQueue = new Queue<
      IntegrationQueueJobData,
      void,
      string
    >(INTEGRATION_QUEUE_NAME, {
      connection: getQueueRedis(),
      prefix: integrationQueuePrefix(),
      defaultJobOptions: {
        attempts: 8,
        backoff: { type: "exponential", delay: 5_000 },
        removeOnComplete: { age: 24 * 60 * 60, count: 10_000 },
        removeOnFail: { age: 30 * 24 * 60 * 60, count: 50_000 },
      },
    });
    global.__commerceIntegrationQueuePrefix = expectedPrefix;
    integrationLog("queue.producer_initialized", {
      queue: INTEGRATION_QUEUE_NAME,
      prefix: expectedPrefix,
    });
    global.__commerceIntegrationQueue.on("error", (error) => {
      integrationLog(
        "queue.producer_error",
        integrationErrorContext(error),
        "error",
      );
    });
  }
  return global.__commerceIntegrationQueue;
}

export async function closeIntegrationQueue() {
  const queue = global.__commerceIntegrationQueue;
  global.__commerceIntegrationQueue = undefined;
  global.__commerceIntegrationQueuePrefix = undefined;
  if (queue) await queue.close();
}

export async function enqueueIntegrationJob(input: {
  connectedStoreId: mongoose.Types.ObjectId | string;
  jobType: IntegrationJobType;
  idempotencyKey: string;
  integrationEventId?: mongoose.Types.ObjectId | string;
  payload?: unknown;
  priority?: number;
  availableAt?: Date;
  session?: mongoose.ClientSession;
}) {
  const record = await IntegrationJobModel.findOneAndUpdate(
    { idempotency_key: input.idempotencyKey },
    {
      $setOnInsert: {
        connected_store_id: input.connectedStoreId,
        integration_event_id: input.integrationEventId,
        job_type: input.jobType,
        idempotency_key: input.idempotencyKey,
        payload: input.payload,
        status: "pending",
        priority: input.priority || 0,
        attempt_count: 0,
        max_attempts: 8,
        available_at: input.availableAt || new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
      session: input.session,
    },
  );

  integrationLog("outbox.job_stored", {
    integration_job_id: record._id.toString(),
    store_id: record.connected_store_id.toString(),
    job_type: record.job_type,
    status: record.status,
    transactional: Boolean(input.session),
  });

  // A record created inside a transaction is dispatched after commit by the
  // caller. Outside a transaction, publish immediately and leave the outbox
  // pending if Redis is temporarily unavailable.
  if (!input.session && record.status === "pending") {
    try {
      await publishIntegrationJob(record._id);
    } catch (error) {
      integrationLog(
        "queue.publish_failed",
        {
          integration_job_id: record._id.toString(),
          job_type: record.job_type,
          ...integrationErrorContext(error),
        },
        "error",
      );
    }
  }
  return record;
}

export async function publishIntegrationJob(
  integrationJobId: mongoose.Types.ObjectId | string,
) {
  const record = await IntegrationJobModel.findOne({
    _id: integrationJobId,
    status: "pending",
    available_at: { $lte: new Date() },
  });
  if (!record) return null;

  const queueJobId = sha256(record.idempotency_key);
  const delay = Math.max(0, record.available_at.getTime() - Date.now());
  const options: JobsOptions = {
    jobId: queueJobId,
    // Domain priorities use larger numbers for more important work, while
    // BullMQ treats smaller positive numbers as higher priority.
    priority: Math.max(1, 1000 - record.priority),
    delay,
    attempts: record.max_attempts,
  };
  await getIntegrationQueue().add(
    record.job_type,
    { integrationJobId: record._id.toString() },
    options,
  );
  await IntegrationJobModel.updateOne(
    { _id: record._id, status: "pending" },
    {
      $set: {
        status: "queued",
        queue_job_id: queueJobId,
        published_at: new Date(),
      },
      $unset: { error_code: 1, error_message: 1 },
    },
  );
  integrationLog("queue.job_published", {
    integration_job_id: record._id.toString(),
    store_id: record.connected_store_id.toString(),
    job_type: record.job_type,
    queue_job_id: queueJobId,
    delay_ms: delay,
  });
  return queueJobId;
}

export async function dispatchPendingIntegrationJobs(limit = 100) {
  const records = await IntegrationJobModel.find({
    status: "pending",
    available_at: { $lte: new Date() },
  })
    .sort({ priority: -1, available_at: 1 })
    .limit(Math.min(500, Math.max(1, limit)))
    .select("_id");

  const published: string[] = [];
  for (const record of records) {
    try {
      const queueJobId = await publishIntegrationJob(record._id);
      if (queueJobId) published.push(record._id.toString());
    } catch (error) {
      integrationLog(
        "queue.outbox_dispatch_failed",
        {
          integration_job_id: record._id.toString(),
          ...integrationErrorContext(error),
        },
        "error",
      );
      await IntegrationJobModel.updateOne(
        { _id: record._id },
        {
          $set: {
            error_code:
              error instanceof Error ? error.name : "redis_publish_error",
            error_message: (error instanceof Error
              ? error.message
              : "Unable to publish integration job to Redis"
            ).slice(0, 2000),
          },
        },
      );
    }
  }
  if (published.length > 0) {
    integrationLog("queue.outbox_dispatched", { published: published.length });
  }
  return published;
}

export async function recoverOrphanedQueuedIntegrationJobs(limit = 1000) {
  const queue = getIntegrationQueue();
  const records = await IntegrationJobModel.find({ status: "queued" })
    .sort({ published_at: 1 })
    .limit(Math.min(5000, Math.max(1, limit)))
    .select("_id queue_job_id");

  let recovered = 0;
  for (const record of records) {
    const queueJob = record.queue_job_id
      ? await queue.getJob(record.queue_job_id)
      : null;
    if (queueJob) continue;
    const result = await IntegrationJobModel.updateOne(
      { _id: record._id, status: "queued" },
      {
        $set: { status: "pending", available_at: new Date() },
        $unset: {
          queue_job_id: 1,
          published_at: 1,
          error_code: 1,
          error_message: 1,
        },
      },
    );
    recovered += result.modifiedCount;
  }
  if (recovered > 0) {
    integrationLog("queue.orphaned_jobs_recovered", { recovered });
  }
  return recovered;
}
