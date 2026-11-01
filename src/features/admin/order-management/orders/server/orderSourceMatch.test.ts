import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  buildOrderMatchStage,
  buildOrderSourceMatch,
} from "./orderFilterPipeline";

const idA = "64b000000000000000000001";
const idB = "64b000000000000000000002";

test("single order source id matches order_source", () => {
  const match = buildOrderSourceMatch(idA);
  assert.ok(match?.order_source instanceof mongoose.Types.ObjectId);
  assert.equal(String(match?.order_source), idA);
});

test("multiple ids use $in", () => {
  const match = buildOrderSourceMatch(`${idA},${idB}`);
  assert.equal(match?.order_source.$in.length, 2);
});

test("WooCommerce channel matches source_channel", () => {
  assert.deepEqual(buildOrderSourceMatch("channel:woocommerce"), {
    source_channel: "woocommerce",
  });
});

test("WooCommerce and Shopify together use $in", () => {
  assert.deepEqual(
    buildOrderSourceMatch("channel:woocommerce,channel:shopify"),
    { source_channel: { $in: ["woocommerce", "shopify"] } },
  );
});

test("ids and channel together match either", () => {
  const match = buildOrderSourceMatch(`${idA},channel:woocommerce`);
  const or = match?.$and[0].$or;
  assert.equal(or.length, 2);
  assert.equal(String(or[0].order_source), idA);
  assert.deepEqual(or[1], { source_channel: "woocommerce" });
});

test("empty value yields no match", () => {
  assert.equal(buildOrderSourceMatch(" , "), null);
});

test("combined filter does not clobber the unassigned-employee $or", () => {
  const match = buildOrderMatchStage(
    { orderSource: `${idA},channel:woocommerce`, employee: "unassigned" },
    { allowEmployeeFilter: true },
  );
  assert.equal(match.$or.length, 2);
  assert.equal(match.$and[0].$or.length, 2);
});
