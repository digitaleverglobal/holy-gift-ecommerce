import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  buildCustomerSearchFilter,
  buildOrderFilterStages,
  buildOrderSearchMatch,
} from "./orderFilterPipeline";

const customerId = new mongoose.Types.ObjectId("64b000000000000000000001");

test("customer search keeps the old name/phone conditions, with and without +880", () => {
  const { $or } = buildCustomerSearchFilter("+8801711");
  assert.equal($or.length, 5);
  assert.deepEqual($or[1], { phone: { $regex: "\\+8801711", $options: "i" } });
  // Prefix stripped, so "+8801711…" also finds customers stored as "01711…"
  assert.deepEqual($or[2], { phone: { $regex: "1711", $options: "i" } });
});

test("search keyword is regex-escaped", () => {
  const { $or } = buildCustomerSearchFilter("a.b(");
  assert.deepEqual($or[0], { name: { $regex: "a\\.b\\(", $options: "i" } });
});

test("order search matches resolved customers, invoice and address", () => {
  const { $or } = buildOrderSearchMatch("INV-1", [customerId]);
  assert.deepEqual($or, [
    { customer: { $in: [customerId] } },
    { invoice_id: { $regex: "INV-1", $options: "i" } },
    { shipping_address: { $regex: "INV-1", $options: "i" } },
  ]);
});

test("no matching customers still searches invoice and address", () => {
  assert.equal(buildOrderSearchMatch("INV-1", []).$or.length, 2);
});

test("search with resolved customers adds no customer join", () => {
  const { stages, customerHydrated } = buildOrderFilterStages(
    { query: "rahim", ref: "pending" },
    { searchCustomerIds: [customerId] },
  );
  assert.equal(customerHydrated, false);
  assert.equal(stages.some((stage) => stage.$lookup), false);
  assert.deepEqual(stages[0], { $match: { order_status: "pending" } });
  assert.equal(stages[1].$match.$or[0].customer.$in[0], customerId);
});

test("without resolved customers search falls back to the customer join", () => {
  const { stages, customerHydrated } = buildOrderFilterStages({
    query: "rahim",
  });
  assert.equal(customerHydrated, true);
  assert.equal(stages[0].$lookup.from, "customers");
});

test("customer level still joins customers when search is resolved", () => {
  const { stages, customerHydrated } = buildOrderFilterStages(
    { query: "rahim", customerLevel: "2" },
    { searchCustomerIds: [customerId] },
  );
  assert.equal(customerHydrated, true);
  assert.ok(stages.some((stage) => stage.$lookup?.from === "customers"));
});
