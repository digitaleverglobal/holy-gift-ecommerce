import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RETENTION_TARGETS,
  buildTargetFilter,
  computeCutoff,
  confirmationPhrase,
  isRetentionMonths,
} from "./retentionPlan";

const target = (key: string) => RETENTION_TARGETS.find((t) => t.key === key)!;
const ctx = {
  cutoff: new Date("2026-08-07T00:00:00Z"),
  changedBefore: new Date("2026-11-07T10:00:00Z"),
  finishedOrderStatuses: ["completed", "cancelled", "my_custom_done"],
};

test("cutoff is the same day N calendar months back", () => {
  const now = new Date("2026-11-07T10:00:00Z");
  assert.equal(computeCutoff(3, now).toISOString(), "2026-08-07T10:00:00.000Z");
  assert.equal(computeCutoff(12, now).toISOString(), "2025-11-07T10:00:00.000Z");
});

test("cutoff clamps to the end of a shorter month", () => {
  const now = new Date("2026-05-31T00:00:00Z");
  assert.equal(computeCutoff(3, now).toISOString(), "2026-02-28T00:00:00.000Z");
});

test("orders: old, finished by the registry, and unchanged since the backup", () => {
  assert.deepEqual(buildTargetFilter(target("orders"), ctx), {
    createdAt: { $lt: ctx.cutoff },
    updatedAt: { $lt: ctx.changedBefore },
    order_status: { $in: ["completed", "cancelled", "my_custom_done"] },
  });
});

test("no finished statuses known means no order matches, not all", () => {
  const filter = buildTargetFilter(target("orders"), { ...ctx, finishedOrderStatuses: [] });
  assert.deepEqual(filter.order_status, { $in: [] });
});

test("modules with their own status list and their own date fields", () => {
  assert.deepEqual(buildTargetFilter(target("supportTickets"), ctx), {
    created_at: { $lt: ctx.cutoff },
    updated_at: { $lt: ctx.changedBefore },
    status: { $in: ["resolved", "closed"] },
  });
});

test("logs are deleted by age alone", () => {
  assert.deepEqual(buildTargetFilter(target("activityLogs"), ctx), {
    created_at: { $lt: ctx.cutoff },
    updated_at: { $lt: ctx.changedBefore },
  });
});

test("setup and accounting data is never a target", () => {
  const models = RETENTION_TARGETS.flatMap((t) => [t.model, ...(t.children ?? []).map((c) => c.model)]);
  for (const kept of [
    "Product", "ProductVariant", "Customer", "Admins", "Role", "Income", "Expense",
    "Purchase", "ReturnPurchase", "Supplier", "PaymentHistory", "DailyProfitLoss",
    "CourierCredential", "Spin", "CustomerReward", "OrderAutoAssign", "DataRetentionRun",
  ]) {
    assert.ok(!models.includes(kept), `${kept} must never be deleted`);
  }
});

test("only the offered periods are accepted", () => {
  assert.ok(isRetentionMonths(6));
  assert.ok(!isRetentionMonths(1));
  assert.ok(!isRetentionMonths("6"));
  assert.equal(confirmationPhrase(6), "DELETE OLDER THAN 6 MONTHS");
});
