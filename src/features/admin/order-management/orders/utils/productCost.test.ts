import { test } from "node:test";
import assert from "node:assert/strict";
import { formatProductCostCell } from "./productCost";

test("a complete cost is a number", () => {
  assert.equal(formatProductCostCell({ cost: 1250, itemsWithoutCost: 0 }), 1250);
  assert.equal(formatProductCostCell({ cost: 0, itemsWithoutCost: 0 }), 0);
});

test("a partial cost says so", () => {
  assert.equal(
    formatProductCostCell({ cost: 800, itemsWithoutCost: 1 }),
    "800 (+1 item without cost)",
  );
  assert.equal(
    formatProductCostCell({ cost: 0, itemsWithoutCost: 3 }),
    "0 (+3 items without cost)",
  );
});

test("an order with no items is blank", () => {
  assert.equal(formatProductCostCell(undefined), "");
});
