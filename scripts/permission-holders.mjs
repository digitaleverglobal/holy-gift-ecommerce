/**
 * Read-only report: which roles hold the given permissions, and which of
 * those received it from the sync's one-time auto-grant (recorded since the
 * auto_granted_role_ids field was added; older grants show "not recorded").
 *
 *   pnpm permissions:holders ORDER_DELETE_PRODUCT ORDER_PAYMENTS
 *   pnpm permissions:holders          (no codes → the 5 pre-existing codes
 *                                       that were auto-granted once by mistake)
 *
 * Nothing is changed. Untick in the role editor where needed.
 */
import mongoose from "mongoose";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

// Existed in the role editor before enforcement; an early sync granted them
// to every role (ORDER_PAYMENTS: roles with ADD_PAYMENT) — review these.
const DEFAULT_CODES = [
  "ORDER_DELETE_PRODUCT",
  "ORDER_DELETE_NOTE",
  "ORDER_COPY_INFORMATION",
  "ORDER_HOLD_FOLLOWUPS",
  "ORDER_PAYMENTS",
];

const codes = process.argv.slice(2).filter((a) => !a.startsWith("--"));

async function report() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not configured");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });
  const permissionsCol = mongoose.connection.collection("permissions");
  const rolesCol = mongoose.connection.collection("roles");
  const allRoles = await rolesCol
    .find({}, { projection: { role_name: 1, permissions: 1 } })
    .toArray();

  for (const code of codes.length ? codes : DEFAULT_CODES) {
    const perm = await permissionsCol.findOne({ permission_code: code });
    if (!perm) {
      console.log(`\n${code}: not in the database`);
      continue;
    }
    const holders = allRoles.filter((r) =>
      (r.permissions || []).some((p) => String(p) === String(perm._id)),
    );
    const granted = new Set((perm.auto_granted_role_ids || []).map(String));
    console.log(`\n${code}  [${perm.feature_name}] ${perm.permission}`);
    console.log(
      perm.auto_granted_at
        ? `  auto-granted on ${perm.auto_granted_at.toISOString()}` +
            (perm.auto_granted_role_ids ? "" : " (which roles: not recorded)")
        : "  never auto-granted",
    );
    console.log(`  held by ${holders.length} of ${allRoles.length} role(s):`);
    for (const r of holders) {
      console.log(
        `    - ${r.role_name}${granted.has(String(r._id)) ? "   ← got it from auto-grant" : ""}`,
      );
    }
  }
}

report()
  .catch((error) => {
    console.error("Report failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
