import { test } from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import { hydrateOrderItems, ORDER_ITEM_BATCH_SIZE } from "./batchOrderItems";

const id = () => new Types.ObjectId();

test("restores per-order item order even when grouped query results are reversed", async () => {
  const first = { _id: id(), product_variant_id: id() };
  const second = { _id: id(), product_variant_id: first.product_variant_id };
  const orders = [
    { items: [second, first] },
    { items: [first] },
    { items: [] },
  ];
  const enrichedFirst = { ...first, quantity: 1, unit_price: 10 };
  const enrichedSecond = { ...second, quantity: 3, unit_price: 20 };
  let calls = 0;
  assert.equal(
    await hydrateOrderItems(orders, async () => {
      calls++;
      return [enrichedFirst, enrichedSecond];
    }),
    true,
  );
  assert.equal(calls, 1);
  assert.deepEqual(orders, [
    { items: [enrichedSecond, enrichedFirst] },
    { items: [enrichedFirst] },
    { items: [] },
  ]);
});

test("empty pages make no enrichment query", async () => {
  assert.equal(
    await hydrateOrderItems([{ items: [] }], async () => {
      assert.fail("No query expected");
    }),
    true,
  );
});

test("array references request legacy fallback before any query or mutation", async () => {
  const orders = [{ items: [{ _id: id(), product_variant_id: [id(), id()] }] }];
  const original = orders[0].items;
  assert.equal(
    await hydrateOrderItems(orders, async () =>
      assert.fail("No query expected"),
    ),
    false,
  );
  assert.equal(orders[0].items, original);
});

test("missing or duplicate query results leave the original orders intact", async () => {
  const first = { _id: id() };
  const second = { _id: id() };
  for (const returned of [[first], [first, first]]) {
    const original = [first, second];
    const orders = [{ items: original }];
    assert.equal(await hydrateOrderItems(orders, async () => returned), false);
    assert.equal(orders[0].items, original);
  }
});

test("bounds batch size and does not commit earlier batches when a later query fails", async () => {
  const items = Array.from({ length: ORDER_ITEM_BATCH_SIZE + 1 }, () => ({
    _id: id(),
  }));
  const orders = items.map((item) => ({ items: [item] }));
  const originals = orders.map((order) => order.items);
  let calls = 0;
  await assert.rejects(
    hydrateOrderItems(orders, async (pipeline) => {
      const ids = (pipeline[0] as any).$match._id.$in;
      assert.ok(ids.length <= ORDER_ITEM_BATCH_SIZE);
      if (++calls === 2) throw new Error("Database unavailable");
      return items
        .slice(0, ORDER_ITEM_BATCH_SIZE)
        .map((item) => ({ ...item, quantity: 99 }));
    }),
    /Database unavailable/,
  );
  assert.equal(calls, 2);
  orders.forEach((order, index) => assert.equal(order.items, originals[index]));
});
