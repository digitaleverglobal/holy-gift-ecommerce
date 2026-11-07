/**
 * End-to-end check of the cleanup against a real, throwaway MongoDB:
 * preview → backup → delete → restore.
 *
 * Skipped unless RETENTION_TEST_MONGO_URI is set. The database name must
 * contain "retention_test": the test drops it.
 *
 *   RETENTION_TEST_MONGO_URI=mongodb://127.0.0.1:27099/retention_test \
 *     pnpm exec tsx --test src/features/admin/data-retention/server/retentionService.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const uri = process.env.RETENTION_TEST_MONGO_URI;
const skip = !uri
  ? "set RETENTION_TEST_MONGO_URI to run"
  : !/retention_test/.test(uri)
    ? "the database name must contain retention_test"
    : false;

test("preview, backup, delete and restore", { skip }, async () => {
  process.env.MONGODB_URI = uri;
  const backupDir = mkdtempSync(join(tmpdir(), "retention-backups-"));
  process.env.DATA_RETENTION_BACKUP_DIR = backupDir;
  const mongoose = (await import("mongoose")).default;
  const service = await import("./retentionService");
  const { DataRetentionRunModel } = await import("../schema/dataRetentionRun.schema");
  const { computeCutoff } = await import("../lib/retentionPlan");
  const { connectToDatabase } = await import("@/database/db");

  await connectToDatabase();
  const db = mongoose.connection.db!;
  await db.dropDatabase();
  const col = (model: string) => mongoose.model(model).collection;
  const { ObjectId } = mongoose.Types;

  try {
    const old = new Date("2025-01-01T00:00:00Z");
    const now = new Date();
    const ids = {
      oldDone: new ObjectId(),
      oldPending: new ObjectId(),
      recentDone: new ObjectId(),
      oldCancelledLateNote: new ObjectId(),
      oldResolvedTicket: new ObjectId(),
      oldPendingTicket: new ObjectId(),
    };
    const order = (_id: InstanceType<typeof ObjectId>, order_status: string, at: Date) => ({
      _id, order_status, grand_total: 100, createdAt: at, updatedAt: at,
    });
    await col("Order").insertMany([
      order(ids.oldDone, "completed", old),
      order(ids.oldPending, "pending", old),
      order(ids.recentDone, "completed", now),
      order(ids.oldCancelledLateNote, "cancelled", old),
    ]);
    await col("OrderItem").insertMany([
      { order_id: ids.oldDone, quantity: 1, createdAt: old },
      { order_id: ids.oldDone, quantity: 2, createdAt: old },
      { order_id: ids.oldPending, quantity: 1, createdAt: old },
    ]);
    await col("OrderNote").insertOne({ order_id: ids.oldDone, note: "old", createdAt: old });
    await col("ActivityLog").insertMany([
      { action: "old", created_at: old, updated_at: old },
      { action: "new", created_at: now, updated_at: now },
    ]);
    await col("Support").insertMany([
      { _id: ids.oldResolvedTicket, status: "resolved", created_at: old, updated_at: old },
      { _id: ids.oldPendingTicket, status: "pending", created_at: old, updated_at: old },
    ]);
    await col("SupportNote").insertOne({ support_id: ids.oldResolvedTicket, note: "n" });
    // Setup data is never touched, however old
    await db.collection("products").insertOne({ name: "Gift box", createdAt: old, updatedAt: old });

    // Preview
    const preview = await service.previewRetention(6);
    const count = (key: string) => preview.rows.find((r) => r.key === key)!.count;
    assert.equal(count("orders"), 2, "old completed + old cancelled; not pending, not recent");
    assert.equal(count("activityLogs"), 1);
    assert.equal(count("supportTickets"), 1, "resolved only");

    // Backup. Ids have second precision, and a child id in the backup's own
    // second counts as possibly newer (its parent is kept), so start the
    // backup a second after seeding.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const run = await DataRetentionRunModel.create({
      months: 6,
      cutoff: computeCutoff(6),
      created_by: new ObjectId(),
    });
    const runId = String(run._id);
    const { done } = await service.startRetentionBackup(runId);
    await done;

    const ready = (await DataRetentionRunModel.findById(runId).lean())!;
    assert.equal(ready.status, "backup_ready");
    assert.equal(ready.backup_counts?.orders, 2);
    assert.equal(ready.backup_counts?.orderItems, 2);
    assert.equal(ready.backup_counts?.orderNotes, 1);
    assert.equal(ready.backup_counts?.supportNotes, 1);
    const backupPath = await service.retentionBackupFile(ready);
    assert.ok(backupPath, "the finished file is on disk with the recorded size");
    assert.ok(backupPath!.startsWith(backupDir), "inside the backup folder");
    const lines = gunzipSync(readFileSync(backupPath!)).toString().trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(lines[0].type, "header");
    assert.equal(lines[lines.length - 1].type, "footer");

    // A backup still being written cannot be started twice
    await assert.rejects(
      DataRetentionRunModel.updateOne({ _id: runId }, { $set: { status: "awaiting_backup" } }).then(
        () => service.startRetentionBackup(runId),
      ),
      /being created/,
    );
    await DataRetentionRunModel.updateOne({ _id: runId }, { $set: { status: "backup_ready" } });

    // The download route records this once the file was sent in full
    // (that unlocks deletion there)
    await service.markRetentionBackupDownloaded(runId, ready.backup_file!);
    assert.ok((await DataRetentionRunModel.findById(runId).lean())!.backup_downloaded_at);

    // A note added to an old order after the backup began is not in the file:
    // that order must survive. ObjectIds have second precision, so wait one.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await col("OrderNote").insertOne({ order_id: ids.oldCancelledLateNote, note: "late" });

    // Delete
    await DataRetentionRunModel.updateOne({ _id: runId }, { $set: { status: "running" } });
    await service.executeRetentionRun(runId);

    const exists = async (model: string, filter: object) =>
      (await col(model).countDocuments(filter)) > 0;
    assert.ok(!(await exists("Order", { _id: ids.oldDone })), "old completed order deleted");
    assert.ok(!(await exists("OrderItem", { order_id: ids.oldDone })), "its items deleted");
    assert.ok(!(await exists("OrderNote", { order_id: ids.oldDone })), "its notes deleted");
    assert.ok(await exists("Order", { _id: ids.oldPending }), "unfinished order kept");
    assert.ok(await exists("OrderItem", { order_id: ids.oldPending }), "and its items");
    assert.ok(await exists("Order", { _id: ids.recentDone }), "recent order kept");
    assert.ok(await exists("Order", { _id: ids.oldCancelledLateNote }), "order with a late note kept");
    assert.ok(await exists("OrderNote", { order_id: ids.oldCancelledLateNote }), "and its late note");
    assert.equal(await col("ActivityLog").countDocuments(), 1, "only the recent log is left");
    assert.ok(!(await exists("Support", { _id: ids.oldResolvedTicket })));
    assert.ok(!(await exists("SupportNote", { support_id: ids.oldResolvedTicket })));
    assert.ok(await exists("Support", { _id: ids.oldPendingTicket }), "open ticket kept");
    assert.equal(await db.collection("products").countDocuments(), 1, "products untouched");

    const finished = (await DataRetentionRunModel.findById(runId).lean())!;
    assert.equal(finished.status, "completed");
    assert.equal(finished.deleted_counts?.orders, 1);
    assert.equal(finished.deleted_counts?.orderItems, 2);

    // Restore the server's backup file with the script
    const output = execFileSync(
      process.execPath,
      ["--import", "tsx", "scripts/restore-retention-backup.ts", backupPath!],
      { env: { ...process.env, MONGODB_URI: uri }, encoding: "utf8" },
    );
    assert.match(output, /orders: 2, restored 1/, "the kept order already existed");

    const restored = await col("Order").findOne({ _id: ids.oldDone });
    assert.ok(restored, "deleted order is back with the same _id");
    assert.ok(restored!.createdAt instanceof Date, "dates restore as dates");
    assert.equal(await col("OrderItem").countDocuments({ order_id: ids.oldDone }), 2);
    assert.equal(await col("ActivityLog").countDocuments(), 2);
  } finally {
    await db.dropDatabase();
    await mongoose.disconnect();
    rmSync(backupDir, { recursive: true, force: true });
  }
});
