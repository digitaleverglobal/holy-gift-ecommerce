import mongoose, { Types } from "mongoose";
import type { Collection, Document } from "mongodb";
import { createWriteStream, promises as fs } from "node:fs";
import { once } from "node:events";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { connectToDatabase } from "@/database/db";
import { BadRequestError } from "@/lib/errors/custom-errors";
// Imported for their side effect: each registers the model the plan names
import "@/features/admin/orders/schema/orderSchema";
import "@/features/admin/orders/schema/noteSchema";
import "@/features/admin/orders/schema/orderPaymentSchema";
import "@/features/admin/orders/schema/trackingHistorySchema";
import "@/features/admin/ivr/schema/echoReachIVRCall.schema";
import "@/features/admin/preOrder/schema/preOrderSchema";
import "@/features/admin/orders/schema/incompleteOrderSchema";
import "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import "@/features/admin/followups/schema/followUpSchema";
import "@/features/admin/followups/schema/alertSchema";
import "@/features/admin/support/support/schema/support.schema";
import "@/features/admin/support/schema/supportNote.schema";
import "@/features/admin/ivr/schema/ivrCall.schema";
import "@/features/client/cart/schema/cart.schema";
import "@/features/admin/notifications/schema/notification.schema";
import "@/features/admin/notifications/schema/notification-read.schema";
import "@/features/admin/employee-requests/schema/employee-request.schema";
import "@/features/admin/activityLog/schema/activityLogSchema";
import "@/features/admin/admins/schema/loginInfo.schema";
import "@/features/admin/integrations/schema/integrationEvent.schema";
import "@/features/admin/integrations/schema/integrationJob.schema";
import {
  getActsAsFromSnapshot,
  getOrderStatusSnapshot,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";
import {
  DataRetentionRunModel,
  IDataRetentionRun,
} from "../schema/dataRetentionRun.schema";
import {
  FINISHED_ORDER_ACTS_AS,
  RETENTION_TARGETS,
  RetentionFilterContext,
  RetentionGroup,
  buildTargetFilter,
  computeCutoff,
} from "../lib/retentionPlan";

// Small batches with a pause between them: the production database is a
// single small node that also serves the live site
const BATCH_SIZE = 500;
const PAUSE_BETWEEN_BATCHES_MS = 150;
const COUNT_TIMEOUT_MS = 60_000;
/** A running cleanup without a heartbeat for this long was interrupted */
export const STALE_RUN_MS = 5 * 60 * 1000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function collectionFor(modelName: string): Collection<Document> {
  return mongoose.model(modelName).collection as unknown as Collection<Document>;
}

async function finishedOrderStatuses(): Promise<string[]> {
  const snapshot = await getOrderStatusSnapshot();
  return Array.from(snapshot.knownSlugs).filter((slug) =>
    (FINISHED_ORDER_ACTS_AS as readonly string[]).includes(
      getActsAsFromSnapshot(snapshot, slug),
    ),
  );
}

async function filterContext(
  cutoff: Date,
  changedBefore: Date,
): Promise<RetentionFilterContext> {
  return {
    cutoff,
    changedBefore,
    finishedOrderStatuses: await finishedOrderStatuses(),
  };
}

/**
 * Walks the matching records in _id order, `BATCH_SIZE` at a time. The _id
 * index makes each page cheap even while earlier pages are being deleted.
 */
async function forEachBatch(
  collection: Collection<Document>,
  filter: Record<string, unknown>,
  projection: Document | undefined,
  handle: (docs: Document[]) => Promise<void>,
): Promise<void> {
  let lastId: Types.ObjectId | null = null;
  for (;;) {
    const page: Document[] = await collection
      .find(lastId ? { ...filter, _id: { $gt: lastId } } : filter, {
        projection,
        sort: { _id: 1 },
        limit: BATCH_SIZE,
        maxTimeMS: COUNT_TIMEOUT_MS,
      })
      .toArray();
    if (!page.length) return;
    await handle(page);
    lastId = page[page.length - 1]._id as Types.ObjectId;
    if (page.length < BATCH_SIZE) return;
  }
}

export interface RetentionPreviewRow {
  key: string;
  label: string;
  group: RetentionGroup;
  count: number;
  children: string[];
}

export async function previewRetention(
  months: number,
): Promise<{ cutoff: Date; rows: RetentionPreviewRow[] }> {
  await connectToDatabase();
  const now = new Date();
  const cutoff = computeCutoff(months, now);
  const ctx = await filterContext(cutoff, now);

  const rows: RetentionPreviewRow[] = [];
  // One at a time, so the counts do not load the database all at once
  for (const target of RETENTION_TARGETS) {
    const count = await collectionFor(target.model).countDocuments(
      buildTargetFilter(target, ctx),
      { maxTimeMS: COUNT_TIMEOUT_MS },
    );
    rows.push({
      key: target.key,
      label: target.label,
      group: target.group,
      count,
      children: (target.children ?? []).map((c) => c.label),
    });
  }
  return { cutoff, rows };
}

/** Where finished backups are kept on the server, outside the app folder. */
export function retentionBackupDir(): string {
  return (
    process.env.DATA_RETENTION_BACKUP_DIR ||
    path.join(os.homedir(), "data-retention-backups")
  );
}

/**
 * Writes every record the run would delete, one JSON line per record:
 * `{"c": collection, "d": document}` in canonical Extended JSON, so ids and
 * dates restore exactly (scripts/restore-retention-backup.ts). Starts with a
 * header line and ends with a footer line holding the counts.
 */
async function writeBackupContent(
  run: IDataRetentionRun,
  startedAt: Date,
  write: (chunk: string) => Promise<void>,
  onBatch: () => Promise<void>,
): Promise<Record<string, number>> {
  const EJSON = mongoose.mongo.BSON.EJSON;
  const ctx = await filterContext(run.cutoff, startedAt);
  const counts: Record<string, number> = {};
  const line = (collection: string, doc: Document) =>
    `${EJSON.stringify({ c: collection, d: doc }, { relaxed: false })}\n`;

  await write(
    `${JSON.stringify({
      type: "header",
      runId: String(run._id),
      months: run.months,
      cutoff: run.cutoff,
      backupStartedAt: startedAt,
    })}\n`,
  );

  for (const target of RETENTION_TARGETS) {
    const collection = collectionFor(target.model);
    counts[target.key] = 0;
    for (const child of target.children ?? []) counts[child.key] = 0;

    await forEachBatch(collection, buildTargetFilter(target, ctx), undefined, async (docs) => {
      await write(docs.map((doc) => line(collection.collectionName, doc)).join(""));
      counts[target.key] += docs.length;

      const ids = docs.map((doc) => doc._id);
      for (const child of target.children ?? []) {
        const childCollection = collectionFor(child.model);
        const childDocs = await childCollection
          .find({ [child.parentField]: { $in: ids } }, { maxTimeMS: COUNT_TIMEOUT_MS })
          .toArray();
        if (childDocs.length) {
          await write(childDocs.map((doc) => line(childCollection.collectionName, doc)).join(""));
        }
        counts[child.key] += childDocs.length;
      }
      await onBatch();
    });
  }

  // The restore script warns about a file without this line (cut off)
  await write(`${JSON.stringify({ type: "footer", counts })}\n`);
  return counts;
}

/**
 * Starts writing the backup to a file on the server. The run becomes
 * backup_ready only once the whole file is on disk; `done` settles then.
 * A backup with no progress for STALE_RUN_MS may be started again.
 */
export async function startRetentionBackup(
  runId: string,
): Promise<{ startedAt: Date; done: Promise<void> }> {
  await connectToDatabase();
  const startedAt = new Date();
  const stale = new Date(startedAt.getTime() - STALE_RUN_MS);

  const run = await DataRetentionRunModel.findOneAndUpdate(
    {
      _id: runId,
      $or: [
        { status: "backup_ready" },
        { status: "awaiting_backup", backup_started_at: { $exists: false } },
        { status: "awaiting_backup", backup_error: { $exists: true } },
        { status: "awaiting_backup", heartbeat_at: { $lt: stale } },
      ],
    },
    {
      $set: { status: "awaiting_backup", backup_started_at: startedAt, heartbeat_at: startedAt },
      $unset: {
        backup_completed_at: 1,
        backup_downloaded_at: 1,
        backup_file: 1,
        backup_size: 1,
        backup_error: 1,
      },
    },
    { new: true },
  ).lean<IDataRetentionRun>();
  if (!run) {
    throw new BadRequestError("This cleanup can no longer be backed up, or its backup is being created");
  }

  const done = buildBackupFile(run, startedAt);
  return { startedAt, done };
}

async function buildBackupFile(run: IDataRetentionRun, startedAt: Date): Promise<void> {
  const runId = String(run._id);
  const dir = retentionBackupDir();
  const day = startedAt.toISOString().slice(0, 10);
  const finalPath = path.join(
    dir,
    `cleanup-backup_${day}_older-than-${run.months}-months_${runId}.jsonl.gz`,
  );
  const partPath = `${finalPath}.part`;

  try {
    await fs.mkdir(dir, { recursive: true });
    const gzip = createGzip();
    const file = createWriteStream(partPath);
    const finished = pipeline(gzip, file);
    // Awaited below; this only stops an early failure (disk full) from
    // being reported as unhandled before then
    finished.catch(() => {});

    const write = async (chunk: string) => {
      if (!gzip.write(chunk)) await once(gzip, "drain");
    };
    const heartbeat = async () => {
      await DataRetentionRunModel.updateOne(
        { _id: runId, backup_started_at: startedAt },
        { $set: { heartbeat_at: new Date() } },
      );
    };

    const counts = await writeBackupContent(run, startedAt, write, heartbeat);
    gzip.end();
    await finished;

    // Only a complete file gets the final name
    await fs.rename(partPath, finalPath);
    const { size } = await fs.stat(finalPath);

    await DataRetentionRunModel.updateOne(
      { _id: runId, backup_started_at: startedAt, status: "awaiting_backup" },
      {
        $set: {
          status: "backup_ready",
          backup_completed_at: new Date(),
          backup_counts: counts,
          backup_file: finalPath,
          backup_size: size,
        },
      },
    );
  } catch (error) {
    await fs.rm(partPath, { force: true }).catch(() => {});
    await DataRetentionRunModel.updateOne(
      { _id: runId, backup_started_at: startedAt },
      { $set: { backup_error: (error as Error)?.message || String(error) } },
    );
    throw error;
  }
}

/** The finished backup file of a run, if it is still on disk. */
export async function retentionBackupFile(
  run: Pick<IDataRetentionRun, "backup_file" | "backup_size">,
): Promise<string | null> {
  if (!run.backup_file) return null;
  // Only ever serve files from the backup folder
  const resolved = path.resolve(run.backup_file);
  if (path.dirname(resolved) !== path.resolve(retentionBackupDir())) return null;
  try {
    const { size } = await fs.stat(resolved);
    return size === run.backup_size ? resolved : null;
  } catch {
    return null;
  }
}

/** The browser read the whole file: deletion may go ahead. */
export async function markRetentionBackupDownloaded(
  runId: string,
  backupFile: string,
): Promise<void> {
  await DataRetentionRunModel.updateOne(
    { _id: runId, backup_file: backupFile, status: "backup_ready" },
    { $set: { backup_downloaded_at: new Date() } },
  );
}


/**
 * Deletes what the backup holds. Uses the backup's start time as the
 * "unchanged since" limit, so a record changed after the backup began (and
 * possibly missing from it) is kept. Safe to run again after an interruption:
 * it just continues with what still matches.
 */
export async function executeRetentionRun(runId: string): Promise<void> {
  await connectToDatabase();
  const run = await DataRetentionRunModel.findById(runId).lean<IDataRetentionRun>();
  if (!run?.backup_started_at) throw new Error("Cleanup has no backup");

  const ctx = await filterContext(run.cutoff, run.backup_started_at);
  const deleted: Record<string, number> = { ...(run.deleted_counts ?? {}) };
  // ObjectIds carry their creation second: a child with an id at or after
  // this was added after the backup started, so it is not in the backup
  const createdAfterBackup = Types.ObjectId.createFromTime(
    Math.floor(run.backup_started_at.getTime() / 1000),
  );

  try {
    for (const target of RETENTION_TARGETS) {
      const collection = collectionFor(target.model);
      const filter = buildTargetFilter(target, ctx);
      deleted[target.key] ??= 0;
      for (const child of target.children ?? []) deleted[child.key] ??= 0;

      await forEachBatch(collection, filter, { _id: 1 }, async (docs) => {
        let ids = docs.map((doc) => doc._id);

        // A parent that gained a child after the backup is kept whole
        for (const child of target.children ?? []) {
          const late = await collectionFor(child.model).distinct(child.parentField, {
            [child.parentField]: { $in: ids },
            _id: { $gte: createdAfterBackup },
          });
          if (late.length) {
            const keep = new Set(late.map(String));
            ids = ids.filter((id) => !keep.has(String(id)));
          }
        }
        if (!ids.length) return;

        // Children first: an interruption then never leaves orphans behind
        for (const child of target.children ?? []) {
          const result = await collectionFor(child.model).deleteMany({
            [child.parentField]: { $in: ids },
          });
          deleted[child.key] += result.deletedCount;
        }
        // The filter again: a record that changed since the page was read stays
        const result = await collection.deleteMany({ ...filter, _id: { $in: ids } });
        deleted[target.key] += result.deletedCount;

        await DataRetentionRunModel.updateOne(
          { _id: runId },
          {
            $set: {
              deleted_counts: deleted,
              current_target: target.label,
              heartbeat_at: new Date(),
            },
          },
        );
        await sleep(PAUSE_BETWEEN_BATCHES_MS);
      });
    }

    await DataRetentionRunModel.updateOne(
      { _id: runId },
      {
        $set: { status: "completed", finished_at: new Date(), deleted_counts: deleted },
        $unset: { current_target: 1 },
      },
    );
  } catch (error) {
    await DataRetentionRunModel.updateOne(
      { _id: runId },
      {
        $set: {
          status: "failed",
          finished_at: new Date(),
          deleted_counts: deleted,
          error: (error as Error)?.message || String(error),
        },
      },
    );
    throw error;
  }
}
