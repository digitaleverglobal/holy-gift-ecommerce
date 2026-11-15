/**
 * Restores a data cleanup backup (the .jsonl.gz file downloaded from
 * Security Settings → Data Cleanup) into the database.
 *
 *   pnpm exec tsx scripts/restore-retention-backup.ts <file.jsonl.gz> --check
 *   pnpm exec tsx scripts/restore-retention-backup.ts <file.jsonl.gz>
 *
 * --check only reads the file and reports what it holds. Records that still
 * exist are skipped (same _id), so running it twice is safe.
 * Uses MONGODB_URI from the environment / .env files.
 */
import { createReadStream } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import { loadEnvConfig } from "@next/env";
import { BSON, MongoClient, type AnyBulkWriteOperation, type Document } from "mongodb";

const { EJSON } = BSON;

loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });

const file = process.argv[2];
const checkOnly = process.argv.includes("--check");
const BATCH = 500;

async function main() {
  if (!file || file.startsWith("--")) {
    throw new Error("Usage: restore-retention-backup.ts <file.jsonl.gz> [--check]");
  }

  const client = checkOnly ? null : new MongoClient(process.env.MONGODB_URI ?? "");
  if (client) {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
    await client.connect();
  }
  const db = client?.db();

  const pending = new Map<string, AnyBulkWriteOperation<Document>[]>();
  const read: Record<string, number> = {};
  const inserted: Record<string, number> = {};
  let header: Record<string, unknown> | null = null;
  let footer: { counts?: Record<string, number> } | null = null;

  const flush = async (collection: string) => {
    const ops = pending.get(collection);
    if (!ops?.length || !db) return;
    pending.set(collection, []);
    const result = await db.collection(collection).bulkWrite(ops, { ordered: false });
    inserted[collection] = (inserted[collection] ?? 0) + result.upsertedCount;
  };

  const lines = createInterface({
    input: createReadStream(file).pipe(createGunzip()),
    crlfDelay: Infinity,
  });

  for await (const line of lines) {
    if (!line.trim()) continue;
    const entry = EJSON.parse(line, { relaxed: false }) as {
      type?: string;
      c?: string;
      d?: Document;
      counts?: Record<string, number>;
    };
    if (entry.type === "header") {
      header = entry as Record<string, unknown>;
      continue;
    }
    if (entry.type === "footer") {
      footer = entry;
      continue;
    }
    if (!entry.c || !entry.d) continue;

    read[entry.c] = (read[entry.c] ?? 0) + 1;
    if (!db) continue;
    // Insert only when missing: never overwrite a record that exists again
    const ops = pending.get(entry.c) ?? [];
    ops.push({
      updateOne: {
        filter: { _id: entry.d._id },
        update: { $setOnInsert: entry.d },
        upsert: true,
      },
    });
    pending.set(entry.c, ops);
    if (ops.length >= BATCH) await flush(entry.c);
  }
  for (const collection of pending.keys()) await flush(collection);

  console.log("Backup:", header ? JSON.stringify(header) : "no header line");
  if (!footer) {
    console.error(
      "WARNING: no footer line. The file is incomplete (download cut off); " +
        "it does not hold every deleted record.",
    );
    process.exitCode = 1;
  }
  console.log("Records in file, per collection:");
  for (const [collection, count] of Object.entries(read)) {
    const restored = checkOnly ? "" : `, restored ${inserted[collection] ?? 0} (rest already existed)`;
    console.log(`  ${collection}: ${count}${restored}`);
  }
  if (checkOnly) console.log("--check: nothing written");

  await client?.close();
}

main().catch((error) => {
  console.error(`Failed: ${error?.message || error}`);
  process.exitCode = 1;
});
