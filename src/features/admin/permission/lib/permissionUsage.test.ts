/**
 * Guards against "dead" permissions: a code that shows in the role editor but
 * that no screen or API checks, so ticking it does nothing. That is exactly
 * how ORDER_CUSTOMER_PRODUCT_PRICE went unenforced in production.
 *
 * NOT_WIRED_YET is the to-do list of codes still waiting to be wired up.
 * Remove a code from it when you wire it; the test fails if a listed code
 * is already used (so the list cannot go stale) or if a new code is added
 * without being checked anywhere.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PERMISSIONS } from "./constants";

const NOT_WIRED_YET = new Set([
  "ADMIN_ORDER_DISTRIBUTION_SWITCH",
  "AGENT_INCENTIVE_ASSIGN_ROLE",
  "AGENT_INCENTIVE_GENERATE_REPORT",
  "AGENT_INCENTIVE_MANAGE_CONFIG",
  "AGENT_INCENTIVE_VIEW_DASHBOARD",
  "AGENT_INCENTIVE_VIEW_ROLE_HISTORY",
  "APPROVED_COD_CHANGED",
  "BILLING_VIEW",
  "COMPLAINT_DASHBOARD_VIEW_ANALYTICS",
  "COMPLAINT_DASHBOARD_VIEW_PERFORMANCE",
  "COMPLAINT_EXPORT",
  "COMPLAINT_SLA_VIEW_BREACHES",
  "COMPLAINT_SLA_VIEW_CONFIG",
  "COMPLAINT_SLA_VIEW_WARNINGS",
  "COMPLAINT_TEAM_ADD_MEMBERS",
  "COMPLAINT_TEAM_REMOVE_MEMBERS",
  "COMPLAINT_TEAM_VIEW_MEMBERS",
  "COMPLAINT_TEAM_VIEW_PERFORMANCE",
  "COMPLAINT_VIEW_COMMUNICATIONS",
  "CUSTOMER_DELETE",
  "CUSTOMER_EVERYONE_FOLLOWUPS",
  "CUSTOMER_FOLLOWUPS",
  "EMPLOYEE_REQUEST_DELETE",
  "FCR_VIEW_STATISTICS",
  "MIXER_VIEW",
  "NOTIFICATIONS_STEADFAST",
  "NOTIFICATIONS_VIEW",
  // The create-order date is never saved by the API, so there is nothing to gate yet
  "ORDER_ALLOW_CUSTOM_DATE",
  "ORDER_CANCEL_PRE_ORDER",
  "ORDER_COMPLETED_ADD_RETURN",
  "ORDER_DELETE_PRE_ORDER",
  "ORDER_DISCOUNT_REQUESTS",
  "ORDER_EVERYONE_PRE_ORDER",
  "OTHERS_DASHBOARD_GRAPH",
  "OTHERS_DASHBOARD_PROFIT",
  "OTHERS_DATA_EXPORT",
  "RECYCLE_BIN_VIEW",
  "REPORT_COURIER",
  "REPORT_LOGIN_HISTORIES",
  "REPORT_ORDERS",
  "REPORT_ORDERS_BY_EMPLOYEE",
  "REPORT_POS",
  "REPORT_PRODUCT_DAILY_SALES",
  "REPORT_REPEAT_CUSTOMERS",
  "REPORT_SUMMARY",
  "REPORT_TOP_PURCHASED_PRODUCTS",
  "REPORT_TOP_RETURN_PRODUCTS",
  "SETTINGS_BULK_SMS",
]);

const ROOT = path.resolve(__dirname, "../../../../..");
const SRC = path.join(ROOT, "src");
// Files that only define or describe codes — a mention there is not a check
const DEFINITION_FILES = new Set(
  [
    "src/features/admin/permission/lib/constants.ts",
    "src/features/admin/permission/lib/catalog.ts",
    "src/features/admin/permission/lib/catalog.check.ts",
    "src/features/admin/permission/lib/permissionUsage.test.ts",
    "src/data/menuData.ts",
  ].map((f) => path.join(ROOT, f)),
);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function usedCodes(): Set<string> {
  const defs = Object.entries(PERMISSIONS).flatMap(([feature, group]) =>
    Object.entries(group).map(([key, code]) => ({ feature, key, code: code as string })),
  );
  const texts = sourceFiles(SRC)
    .filter((f) => !DEFINITION_FILES.has(f))
    .map((f) => fs.readFileSync(f, "utf8"));
  const used = new Set<string>();
  for (const { feature, key, code } of defs) {
    const ref = new RegExp(`PERMISSIONS\\.${feature}\\.${key}(?![A-Z0-9_])`);
    if (texts.some((t) => ref.test(t) || t.includes(`"${code}"`) || t.includes(`'${code}'`))) {
      used.add(code);
    }
  }
  return used;
}

const allCodes = Object.values(PERMISSIONS).flatMap((g) => Object.values(g) as string[]);
const used = usedCodes();

test("every permission code is checked somewhere (or listed as not wired yet)", () => {
  const dead = allCodes.filter((c) => !used.has(c) && !NOT_WIRED_YET.has(c));
  assert.deepEqual(
    dead,
    [],
    `These permissions appear in the role editor but nothing checks them: ${dead.join(", ")}`,
  );
});

test("the not-wired-yet list has no codes that are already wired or no longer exist", () => {
  const stale = [...NOT_WIRED_YET].filter((c) => used.has(c) || !allCodes.includes(c));
  assert.deepEqual(stale, [], `Remove from NOT_WIRED_YET: ${stale.join(", ")}`);
});

test("the three create-order permissions are actually checked", () => {
  for (const code of [
    "ORDER_CUSTOMER_PRODUCT_PRICE",
    "ORDER_DISCOUNT_OPTION",
    "ORDER_COMPLETED_FROM_CREATE_PAGE",
  ]) {
    assert.ok(used.has(code), `${code} is not checked anywhere`);
  }
});
