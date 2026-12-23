import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifySteadfastStatus,
  isSteadfastFinal,
  planSteadfastTransition,
  STEADFAST_OPEN_STATUSES,
  steadfastStatusLabel,
  courierDisplayLabel,
  STEADFAST_RETURN_REQUEST,
} from "./steadfastStatus";

test("approval-pending statuses are not outcomes", () => {
  for (const s of [
    "delivered_approval_pending",
    "partial_delivered_approval_pending",
    "cancelled_approval_pending",
    "unknown_approval_pending",
  ]) {
    assert.equal(classifySteadfastStatus(s), "in_flight", s);
    assert.equal(isSteadfastFinal(s), false, s);
    assert.equal(planSteadfastTransition(s, "in_courier").orderStatus, undefined, s);
  }
});

test("in_review is a new parcel, not a return", () => {
  assert.equal(classifySteadfastStatus("in_review"), "in_flight");
  assert.equal(planSteadfastTransition("in_review", "in_courier").orderStatus, undefined);
});

test("in-flight statuses never move the order", () => {
  for (const s of ["pending", "hold", "unknown", "", "something_new"]) {
    assert.equal(planSteadfastTransition(s, "in_courier").orderStatus, undefined, s);
  }
});

test("delivered from in_courier completes the order", () => {
  const plan = planSteadfastTransition("delivered", "in_courier");
  assert.equal(plan.orderStatus, "completed");
  assert.equal(plan.complete, true);
  assert.equal(plan.timestampField, "delivered_at");
});

test("delivered does not touch orders outside the courier", () => {
  for (const current of ["completed", "cancelled", "returned", "confirmed", "pending", ""]) {
    const plan = planSteadfastTransition("delivered", current);
    assert.equal(plan.orderStatus, undefined, current);
    assert.ok(plan.reason, current);
  }
});

test("confirmed outcomes map to order statuses", () => {
  assert.equal(planSteadfastTransition("partial_delivered", "in_courier").orderStatus, "partially_returned");
  assert.equal(planSteadfastTransition("returned", "pending_return").orderStatus, "returned");
  assert.equal(planSteadfastTransition("returned", "partially_returned").orderStatus, "returned");
  assert.equal(planSteadfastTransition("DELIVERED", "pending_return").orderStatus, "completed");
});

test("exceptional is flagged, not applied", () => {
  const plan = planSteadfastTransition("exceptional", "in_courier");
  assert.equal(plan.orderStatus, undefined);
  assert.match(plan.reason ?? "", /support/);
  assert.equal(isSteadfastFinal("exceptional"), false);
});

test("only confirmed outcomes finalize COD", () => {
  assert.equal(isSteadfastFinal("delivered"), true);
  assert.equal(isSteadfastFinal("partial_delivered"), true);
  assert.equal(isSteadfastFinal("cancelled"), true);
  assert.equal(isSteadfastFinal("pending"), false);
  assert.equal(isSteadfastFinal("in_review"), false);
});

test("a Steadfast cancel waits as pending_return, never cancelled", () => {
  const plan = planSteadfastTransition("cancelled", "in_courier");
  assert.equal(plan.orderStatus, "pending_return");
  assert.equal(plan.timestampField, "pending_return_initiated_at");
});

test("a repeated Steadfast cancel leaves a pending_return order alone", () => {
  assert.equal(planSteadfastTransition("cancelled", "pending_return").orderStatus, undefined);
});

test("every in-flight status is rechecked, and no confirmed outcome is", () => {
  for (const s of ["in_review", "pending", "hold", "delivered_approval_pending"]) {
    assert.ok((STEADFAST_OPEN_STATUSES as readonly string[]).includes(s), s);
  }
  for (const s of ["delivered", "partial_delivered", "cancelled", "returned"]) {
    assert.equal((STEADFAST_OPEN_STATUSES as readonly string[]).includes(s), false, s);
  }
});

test("order-level events get a readable label but do not move the order", () => {
  assert.equal(steadfastStatusLabel("order.return-in-transit"), "Return in transit");
  assert.equal(classifySteadfastStatus("order.delivered"), "in_flight");
  assert.equal(planSteadfastTransition("order.delivered", "in_courier").orderStatus, undefined);
});

test("orders cancelled by staff are never touched by Steadfast", () => {
  assert.equal(planSteadfastTransition("cancelled", "cancelled").orderStatus, undefined);
  assert.equal(planSteadfastTransition("delivered", "cancelled").orderStatus, undefined);
});

test("an open return request shows as Return Request over the raw pending status", () => {
  assert.equal(
    courierDisplayLabel({ courier_status: STEADFAST_RETURN_REQUEST, steadfast_status: "pending" }),
    "Return Request",
  );
  assert.equal(
    courierDisplayLabel({ courier_status: "pending", steadfast_status: "pending" }),
    "Approved, with courier",
  );
  // A return request is not a confirmed outcome and never settles the order
  assert.equal(classifySteadfastStatus(STEADFAST_RETURN_REQUEST), "in_flight");
  assert.equal(planSteadfastTransition(STEADFAST_RETURN_REQUEST, "in_courier").orderStatus, undefined);
});
