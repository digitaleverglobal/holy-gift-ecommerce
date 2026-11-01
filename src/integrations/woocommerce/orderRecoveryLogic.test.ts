import { test } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateWooWebhookHealth,
  isBackfillableWooOrderStatus,
  orderWebhookTransition,
  resolveBackfillWindow,
  toWooGmtParam,
} from "./orderRecoveryLogic";

const now = new Date("2026-11-01T12:00:00.000Z");
const url = "https://holygift.com.bd/api/integrations/woocommerce/webhooks/KEY";
const topics = ["order.created", "order.updated", "product.created"];
const local = [
  { topic: "order.created", external_webhook_id: "11" },
  { topic: "order.updated", external_webhook_id: "12" },
  { topic: "product.created", external_webhook_id: "13" },
];

test("backfill window clamps the end to now", () => {
  const { from, to } = resolveBackfillWindow(
    "2026-10-28T00:00:00.000Z",
    "2026-12-01T00:00:00.000Z",
    now,
  );
  assert.equal(from.toISOString(), "2026-10-28T00:00:00.000Z");
  assert.equal(to.getTime(), now.getTime());
});

test("backfill window defaults the end to now", () => {
  const { to } = resolveBackfillWindow("2026-10-28", undefined, now);
  assert.equal(to.getTime(), now.getTime());
});

test("backfill window rejects bad input", () => {
  assert.throws(() => resolveBackfillWindow("nope", undefined, now), /start/);
  assert.throws(
    () => resolveBackfillWindow("2026-11-01T13:00:00Z", undefined, now),
    /before/,
  );
  assert.throws(
    () => resolveBackfillWindow("2026-01-01T00:00:00Z", undefined, now),
    /at most/,
  );
});

test("Woo GMT param drops milliseconds and zone", () => {
  assert.equal(
    toWooGmtParam(new Date("2026-10-27T18:00:00.123Z")),
    "2026-10-27T18:00:00",
  );
});

test("checkout drafts and trash are not backfilled", () => {
  assert.equal(isBackfillableWooOrderStatus("processing"), true);
  assert.equal(isBackfillableWooOrderStatus(undefined), true);
  assert.equal(isBackfillableWooOrderStatus("checkout-draft"), false);
  assert.equal(isBackfillableWooOrderStatus("trash"), false);
});

test("all active webhooks are healthy", () => {
  const result = evaluateWooWebhookHealth({
    topics,
    local,
    expectedDeliveryUrl: url,
    remote: [
      { id: 11, topic: "order.created", status: "active", delivery_url: url },
      { id: 12, topic: "order.updated", status: "active", delivery_url: url },
      { id: 13, topic: "product.created", status: "active", delivery_url: url },
    ],
  });
  assert.equal(result.healthy, true);
  assert.equal(result.problems.length, 0);
});

test("disabled, missing and wrong-url webhooks are reported", () => {
  const result = evaluateWooWebhookHealth({
    topics,
    local,
    expectedDeliveryUrl: url,
    remote: [
      { id: 11, topic: "order.created", status: "disabled", delivery_url: url },
      {
        id: 13,
        topic: "product.created",
        status: "active",
        delivery_url: "https://old.example.com/api/other",
      },
    ],
  });
  assert.equal(result.healthy, false);
  assert.deepEqual(
    result.items.map((item) => [item.topic, item.state]),
    [
      ["order.created", "disabled"],
      ["order.updated", "missing"],
      ["product.created", "url_mismatch"],
    ],
  );
});

test("a topic we never registered is missing", () => {
  const result = evaluateWooWebhookHealth({
    topics: ["order.deleted"],
    local,
    expectedDeliveryUrl: url,
    remote: [{ id: 99, topic: "order.deleted", status: "active", delivery_url: url }],
  });
  assert.equal(result.items[0].state, "missing");
});

test("order webhook transitions notify once per change", () => {
  const down = [{ topic: "order.created" }];
  const productOnly = [{ topic: "product.updated" }];
  assert.equal(orderWebhookTransition(undefined, down), "down");
  assert.equal(orderWebhookTransition([], down), "down");
  assert.equal(orderWebhookTransition(productOnly, down), "down");
  assert.equal(orderWebhookTransition(down, down), null);
  assert.equal(orderWebhookTransition(down, []), "recovered");
  assert.equal(orderWebhookTransition(down, productOnly), "recovered");
  assert.equal(orderWebhookTransition([], productOnly), null);
  assert.equal(orderWebhookTransition(undefined, []), null);
});

test("a different host with the same path is still our webhook", () => {
  const result = evaluateWooWebhookHealth({
    topics: ["order.created"],
    local,
    expectedDeliveryUrl: url,
    remote: [
      {
        id: 11,
        topic: "order.created",
        status: "active",
        delivery_url: "https://www.holygift.com.bd/api/integrations/woocommerce/webhooks/KEY",
      },
    ],
  });
  assert.equal(result.healthy, true);
});
