/**
 * Remove permissions that exist in MongoDB but are no longer defined in
 * src/features/admin/permission/lib/constants.ts.
 *
 *   pnpm permissions:cleanup            list orphans and which roles hold them (no writes)
 *   pnpm permissions:cleanup --apply    pull them from every role, then delete them
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import nextEnv from "@next/env";

const root = process.cwd();
const APPLY = process.argv.includes("--apply");
nextEnv.loadEnvConfig(root);

const { PERMISSIONS } = await import(
  pathToFileURL(path.join(root, "src/features/admin/permission/lib/constants.ts")).href
);
const defined = new Set(
  Object.values(PERMISSIONS).flatMap((g) => Object.values(g)),
);

async function cleanup() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not configured");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });
  const permissionsCol = mongoose.connection.collection("permissions");
  const rolesCol = mongoose.connection.collection("roles");

  const orphans = (await permissionsCol.find({}).toArray()).filter(
    (p) => !defined.has(p.permission_code),
  );
  if (!orphans.length) {
    console.log("No orphan permissions.");
    return;
  }

  console.log(`Orphan permissions: ${orphans.length}`);
  for (const o of orphans) {
    const holders = await rolesCol
      .find({ permissions: o._id }, { projection: { role_name: 1 } })
      .toArray();
    console.log(
      `  ${o.permission_code}  [${o.feature_name}] ${o.permission}` +
        `  — held by ${holders.length} role(s)` +
        (holders.length ? `: ${holders.map((r) => r.role_name).join(", ")}` : ""),
    );
  }

  if (!APPLY) {
    console.log("\nNothing changed. Re-run with --apply to remove them.");
    return;
  }

  const ids = orphans.map((o) => o._id);
  const pulled = await rolesCol.updateMany(
    { permissions: { $in: ids } },
    { $pull: { permissions: { $in: ids } } },
  );
  const deleted = await permissionsCol.deleteMany({ _id: { $in: ids } });
  console.log(
    `\nRemoved from ${pulled.modifiedCount} role(s); deleted ${deleted.deletedCount} permission(s).`,
  );
}

cleanup()
  .catch((error) => {
    console.error("Cleanup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
