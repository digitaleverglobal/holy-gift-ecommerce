/**
 * Sync permission definitions into MongoDB.
 *
 *   pnpm sync:permissions              apply
 *   pnpm sync:permissions --dry-run    show what would change, write nothing
 *   pnpm sync:permissions --write-seed also regenerate src/data/permissions-seed.json
 *   pnpm sync:permissions --seed-only  only regenerate the seed file (no DB)
 *
 * Source of truth:
 *   src/features/admin/permission/lib/constants.ts  → which codes exist
 *   src/features/admin/permission/lib/catalog.ts    → group, label, grantFrom
 *
 * What it does:
 *   1. Upserts every code. The group (feature_name) and label (permission) are
 *      always refreshed, so renames in the catalog reach the role editor.
 *      _id never changes, so role assignments are untouched.
 *   2. For every code with `grantFrom` that has not been auto-granted yet,
 *      adds it to the matching roles ONCE and stamps `auto_granted_at` on the
 *      permission. Later runs never re-grant, so admins can revoke freely.
 *
 * Orphans (DB codes no longer defined) are only reported here; remove them
 * with scripts/cleanup-orphan-permissions.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import nextEnv from "@next/env";

const root = process.cwd();
const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const WRITE_SEED = args.has("--write-seed");
const SEED_ONLY = args.has("--seed-only"); // regenerate the seed file, no DB

nextEnv.loadEnvConfig(root);

const libDir = path.join(root, "src/features/admin/permission/lib");
const { PERMISSIONS } = await import(
  pathToFileURL(path.join(libDir, "constants.ts")).href
);
const { PERMISSION_CATALOG } = await import(
  pathToFileURL(path.join(libDir, "catalog.ts")).href
);

function loadDefinitions() {
  const codes = [
    ...new Set(Object.values(PERMISSIONS).flatMap((g) => Object.values(g))),
  ];
  const missing = codes.filter((c) => !PERMISSION_CATALOG[c]);
  if (missing.length) {
    throw new Error(
      `These codes have no entry in catalog.ts: ${missing.join(", ")}`,
    );
  }
  // Same limits as permission.schema.ts — this script bypasses Mongoose.
  const tooLong = codes.filter(
    (c) =>
      PERMISSION_CATALOG[c].group.length > 50 ||
      PERMISSION_CATALOG[c].label.length > 100,
  );
  if (tooLong.length) {
    throw new Error(
      `Group > 50 or label > 100 characters: ${tooLong.join(", ")}`,
    );
  }
  return codes.map((code) => ({
    permission_code: code,
    feature_name: PERMISSION_CATALOG[code].group,
    permission: PERMISSION_CATALOG[code].label,
    grantFrom: PERMISSION_CATALOG[code].grantFrom,
  }));
}

function writeSeed(definitions) {
  const seed = definitions.map(({ feature_name, permission_code, permission }) => ({
    feature_name,
    permission_code,
    permission,
  }));
  const seedPath = path.join(root, "src/data/permissions-seed.json");
  fs.writeFileSync(seedPath, JSON.stringify(seed, null, 2) + "\n");
  console.log(`Wrote ${seed.length} permissions to ${path.relative(root, seedPath)}`);
}

async function sync() {
  const definitions = loadDefinitions();
  if (WRITE_SEED || SEED_ONLY) writeSeed(definitions);
  if (SEED_ONLY) return;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });

  const db = mongoose.connection;
  const permissionsCol = db.collection("permissions");
  const rolesCol = db.collection("roles");

  const existing = await permissionsCol.find({}).toArray();
  const byCode = new Map(existing.map((p) => [p.permission_code, p]));
  const definedCodes = new Set(definitions.map((d) => d.permission_code));

  // ── 1. Upsert definitions ───────────────────────────────────────────────
  const toInsert = definitions.filter((d) => !byCode.has(d.permission_code));
  const toRelabel = definitions.filter((d) => {
    const cur = byCode.get(d.permission_code);
    return (
      cur &&
      (cur.feature_name !== d.feature_name || cur.permission !== d.permission)
    );
  });

  console.log(`\nNew permissions: ${toInsert.length}`);
  for (const d of toInsert) {
    console.log(`  + ${d.permission_code}  [${d.feature_name}] ${d.permission}`);
  }
  console.log(`Regrouped / relabelled: ${toRelabel.length}`);
  for (const d of toRelabel) {
    const cur = byCode.get(d.permission_code);
    console.log(
      `  ~ ${d.permission_code}  [${cur.feature_name}] ${cur.permission}  →  [${d.feature_name}] ${d.permission}`,
    );
  }

  if (!DRY_RUN && (toInsert.length || toRelabel.length)) {
    const now = new Date();
    await permissionsCol.bulkWrite(
      [...toInsert, ...toRelabel].map((d) => ({
        updateOne: {
          filter: { permission_code: d.permission_code },
          update: {
            $set: {
              feature_name: d.feature_name,
              permission: d.permission,
              updated_at: now,
            },
            $setOnInsert: { permission_code: d.permission_code, created_at: now },
          },
          upsert: true,
        },
      })),
    );
  }

  // ── 2. One-time auto-grant ──────────────────────────────────────────────
  const fresh = DRY_RUN
    ? existing
    : await permissionsCol.find({}).toArray();
  const idByCode = new Map(fresh.map((p) => [p.permission_code, p._id]));
  const grantedAlready = new Set(
    fresh.filter((p) => p.auto_granted_at).map((p) => p.permission_code),
  );
  const roles = await rolesCol
    .find({}, { projection: { role_name: 1, permissions: 1 } })
    .toArray();
  const roleHas = (role, id) =>
    (role.permissions || []).some((p) => String(p) === String(id));

  const pendingGrants = definitions.filter(
    (d) => d.grantFrom && !grantedAlready.has(d.permission_code),
  );
  console.log(`\nAuto-grants pending: ${pendingGrants.length}`);

  for (const d of pendingGrants) {
    const id = idByCode.get(d.permission_code); // undefined only in dry-run for new codes
    let targets;
    if (d.grantFrom === "*") {
      targets = roles;
    } else {
      const parentIds = d.grantFrom
        .map((c) => idByCode.get(c))
        .filter(Boolean);
      targets = roles.filter((r) => parentIds.some((pid) => roleHas(r, pid)));
    }
    if (id) targets = targets.filter((r) => !roleHas(r, id));

    const source = d.grantFrom === "*" ? "all roles" : d.grantFrom.join(" / ");
    console.log(
      `  ${d.permission_code} ← ${source}: ${targets.length} role(s)` +
        (targets.length ? ` (${targets.map((r) => r.role_name).join(", ")})` : ""),
    );

    if (!DRY_RUN) {
      if (targets.length) {
        await rolesCol.updateMany(
          { _id: { $in: targets.map((r) => r._id) } },
          { $addToSet: { permissions: id } },
        );
        for (const r of targets) (r.permissions ||= []).push(id);
      }
      // Remember who got it, so a grant can be reviewed or reversed later
      // (scripts/permission-holders.mjs shows them)
      await permissionsCol.updateOne(
        { _id: id },
        {
          $set: {
            auto_granted_at: new Date(),
            auto_granted_role_ids: targets.map((r) => r._id),
          },
        },
      );
    }
  }

  // ── 3. Report orphans ───────────────────────────────────────────────────
  const orphans = fresh.filter((p) => !definedCodes.has(p.permission_code));
  if (orphans.length) {
    console.log(
      `\nOrphans in DB (not defined in constants.ts): ${orphans.length}` +
        "\n  run scripts/cleanup-orphan-permissions.mjs to review/remove",
    );
    for (const o of orphans) console.log(`  ? ${o.permission_code}`);
  }

  console.log(DRY_RUN ? "\nDry run — nothing written." : "\nDone.");
}

sync()
  .catch((error) => {
    console.error("Failed to sync permissions:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
