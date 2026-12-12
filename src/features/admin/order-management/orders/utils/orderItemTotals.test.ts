import { test } from "node:test";
import assert from "node:assert/strict";
import {
  productCostOf,
  sumOrderItemRows,
  type OrderItemRow,
} from "./orderItemTotals";

const base: OrderItemRow = {
  _id: "v1",
  title: "Tee",
  sku: "TEE-M",
  attributes: "",
  image: null,
  available_quantity: 10,
  item_count: 5,
  order_count: 4,
  order_quantity: 10,
  amount: 1000,
  discount: 100,
  after_discount: 900,
  cross_item_count: 2,
  cross_order_count: 1,
  non_cross_order_count: 3,
  cross_order_quantity: 4,
  cross_amount: 400,
  cross_discount: 40,
  cross_after_discount: 360,
  unit_price: 50,
};

test("cost is quantity times unit price for the mode shown", () => {
  assert.equal(productCostOf(base, "all"), 10 * 50);
  assert.equal(productCostOf(base, "only"), 4 * 50);
  assert.equal(productCostOf(base, "exclude"), (10 - 4) * 50);
});

test("a row with no cost sent to the viewer contributes zero", () => {
  const { unit_price, ...withoutCost } = base;
  assert.equal(unit_price, 50);
  assert.equal(productCostOf(withoutCost, "all"), 0);
});

test("footer cost sums the visible rows in the mode", () => {
  const second: OrderItemRow = { ...base, _id: "v2", unit_price: 20, order_quantity: 3, cross_order_quantity: 0 };
  const totals = sumOrderItemRows([base, second], "all");
  assert.equal(totals.cost, 10 * 50 + 3 * 20);
  const onlyCross = sumOrderItemRows([base, second], "only");
  assert.equal(onlyCross.cost, 4 * 50 + 0 * 20);
});
