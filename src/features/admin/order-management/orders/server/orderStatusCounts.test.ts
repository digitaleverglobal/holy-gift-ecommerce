import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  ASSIGNEE_STATUS_COUNT_INDEX,
  STATUS_COUNT_INDEX,
  buildOrderFilterStages,
  buildOrderMatchStage,
  statusCountIndexHint,
  statusCountParams,
} from "./orderFilterPipeline";

const adminId = "64b000000000000000000001";
const from = "2026-11-01T00:00:00.000Z";
const to = "2026-11-08T23:59:59.999Z";

const hintFor = (params: Record<string, string>, scope = {}) =>
  statusCountIndexHint(buildOrderFilterStages(params, scope).stages);

test("counts use the table's filter minus tab and paging", () => {
  const table = {
    ref: "in_courier",
    page: "3",
    limit: "50",
    from,
    to,
    orderTag: "a,b",
  };
  assert.deepEqual(statusCountParams(table), { from, to, orderTag: "a,b" });
});

test("no date range means no date window, for the table and the counts", () => {
  // The counts used to fall back to 30 days here while the table showed all
  const params = { ref: "in_courier" };
  assert.equal(buildOrderMatchStage(params).createdAt, undefined);
  assert.equal(buildOrderMatchStage(statusCountParams(params)).createdAt, undefined);
});

test("a tab's count filter equals that tab's table filter without the status", () => {
  const params = {
    ref: "in_courier",
    from,
    to,
    orderTag: adminId,
    courierStatus: "pending,in_review",
    district: "Dhaka",
  };
  const table = buildOrderMatchStage(params);
  const counts = buildOrderMatchStage(statusCountParams(params));
  const { order_status, ...tableWithoutStatus } = table;
  assert.equal(order_status, "in_courier");
  assert.deepEqual(counts, tableWithoutStatus);
});

test("follow-up window applies only in the Hold Follow Up view", () => {
  const dates = { holdFollowUpFrom: from, holdFollowUpTo: to };
  const holdView = buildOrderMatchStage({ ref: "hold_follow_up", ...dates });
  assert.equal(holdView.order_status, "hold");
  assert.ok(holdView.follow_up_date.$gte instanceof Date);

  // Left via the Status dropdown with the dates still in the URL
  const otherTab = buildOrderMatchStage({ ref: "in_courier", ...dates });
  assert.equal(otherTab.follow_up_date, undefined);
  assert.equal(statusCountParams({ ref: "hold_follow_up", ...dates }).holdFollowUpFrom, undefined);
});

test("courier charged Yes / No / all", () => {
  assert.deepEqual(buildOrderMatchStage({ courierCharged: "Yes" }).courier_charge_to_me, { $gt: 0 });
  assert.deepEqual(buildOrderMatchStage({ courierCharged: "No" }).courier_charge_to_me, {
    $not: { $gt: 0 },
  });
  assert.equal(buildOrderMatchStage({ courierCharged: "all" }).courier_charge_to_me, undefined);
});

test("index hint: no filter and date range use the status index", () => {
  assert.deepEqual(hintFor({}), STATUS_COUNT_INDEX);
  assert.deepEqual(hintFor({ from, to }), STATUS_COUNT_INDEX);
});

test("index hint: assignee restriction or employee filter use the assignee index", () => {
  assert.deepEqual(hintFor({ from }, { restrictToAssignee: adminId }), ASSIGNEE_STATUS_COUNT_INDEX);
  assert.deepEqual(
    hintFor({ employee: `${adminId},64b000000000000000000002` }, { allowEmployeeFilter: true }),
    ASSIGNEE_STATUS_COUNT_INDEX,
  );
});

test("index hint: any other filter reads documents, so no hint", () => {
  assert.equal(hintFor({ orderTag: adminId }), null);
  assert.equal(hintFor({ courierStatus: "pending" }), null);
  // "unassigned" is an $or on assigned_to, not covered
  assert.equal(hintFor({ employee: "unassigned" }, { allowEmployeeFilter: true }), null);
  // search / product / level / notes add stages
  assert.equal(hintFor({ query: "017" }, { searchCustomerIds: [new mongoose.Types.ObjectId()] }), null);
  assert.equal(hintFor({ productIds: adminId }), null);
});
