import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import {
  buildCustomerAnalyticsPipeline,
  buildOrderCandidateConditions,
  customerAnalyticsQuerySchema,
} from "./customerAnalytics";

const conditionsText = (input: Record<string, unknown>) =>
  JSON.stringify(
    buildOrderCandidateConditions(customerAnalyticsQuerySchema.parse(input)),
  );

test("no order-based filter means no candidate prefilter", () => {
  assert.equal(conditionsText({}), "[]");
  assert.equal(conditionsText({ search: "rahim", tag: "no_tag" }), "[]");
  assert.equal(conditionsText({ level: "0" }), "[]");
  assert.equal(conditionsText({ min_orders: 1 }), "[]");
});

test("negative order filters never narrow candidates", () => {
  assert.equal(
    conditionsText({
      order_status_filter: "cancelled",
      order_status_exclude: "true",
    }),
    "[]",
  );
});

test("positive order filters become independent candidate conditions", () => {
  const sourceId = "507f1f77bcf86cd799439011";
  const conditions = buildOrderCandidateConditions(
    customerAnalyticsQuerySchema.parse({
      order_status_filter: "completed",
      order_source_filter: sourceId,
      level: "3",
    }),
  );
  assert.equal(conditions.length, 3);
  const text = JSON.stringify(conditions);
  assert.match(text, /\{"order_status":"completed"\}/);
  assert.match(text, new RegExp(`\\{"order_source":"${sourceId}"\\}`));
  assert.match(text, /"order_status":\{"\$in":\["delivered"/);
});

test("order date range is applied to each candidate condition", () => {
  const text = conditionsText({
    order_status_filter: "completed",
    order_start_date: "2026-10-01",
  });
  assert.match(
    text,
    /"\$and":\[\{"createdAt":\{"\$gte":"2026-10-01T00:00:00\.000Z"\}\},\{"order_status":"completed"\}\]/,
  );
  // With a date range, "has any order" filters narrow to that range.
  assert.match(
    conditionsText({ min_orders: 2, order_start_date: "2026-10-01" }),
    /^\[\{"createdAt":/,
  );
});

test("candidate ids restrict the customer match", () => {
  const id = new mongoose.Types.ObjectId();
  const pipeline = buildCustomerAnalyticsPipeline(
    customerAnalyticsQuerySchema.parse({ order_status_filter: "completed" }),
    true,
    { candidateIds: [id] },
  );
  assert.deepEqual((pipeline[0] as any).$match._id, { $in: [id] });
});

test("export pipeline skips product lookups, drops orders, and caps rows", () => {
  const pipeline = buildCustomerAnalyticsPipeline(
    customerAnalyticsQuerySchema.parse({ level: "2" }),
    false,
    { maximumRows: 10 },
  );
  const text = JSON.stringify(pipeline);
  assert.doesNotMatch(text, /"from":"products"/);
  assert.doesNotMatch(text, /"from":"orderitems"/);
  const sortIndex = pipeline.findIndex((stage) => "$sort" in stage);
  const limitIndex = pipeline.findIndex((stage) => "$limit" in stage);
  assert.ok(sortIndex > 0 && limitIndex === sortIndex + 1);
  assert.ok(
    pipeline
      .slice(0, sortIndex)
      .some((stage) => "$project" in stage && (stage as any).$project.orders === 0),
  );
});

test("invalid tag id is ignored instead of throwing", () => {
  assert.doesNotThrow(() => pipelineText({ tag: "not-an-id" }));
});

const pipelineText = (input: Record<string, unknown>) =>
  JSON.stringify(
    buildCustomerAnalyticsPipeline(customerAnalyticsQuerySchema.parse(input)),
  );

test("count and quantity ranges map to their calculated customer totals", () => {
  const text = pipelineText({
    min_orders: 5,
    max_orders: 5,
    min_delivered_orders: 2,
    max_order_quantity: 12,
    min_delivered_quantity: 4,
  });

  assert.match(text, /"total_orders":\{"\$gte":5,"\$lte":5\}/);
  assert.match(text, /"delivered_orders":\{"\$gte":2\}/);
  assert.match(text, /"order_quantity":\{"\$lte":12\}/);
  assert.match(text, /"delivered_quantity":\{"\$gte":4\}/);
});

test("customer level remains an additional condition when a delivered count is selected", () => {
  const text = pipelineText({
    level: "2",
    min_delivered_orders: 3,
  });

  assert.match(text, /"delivered_orders":\{"\$gte":3\}/);
  assert.match(
    text,
    /"\$and":\[\{"delivered_orders":\{"\$gte":2,"\$lte":5\}\}\]/,
  );
});

test("fraud level follows the shared customer-level definition", () => {
  const text = pipelineText({ level: "-1" });

  assert.match(
    text,
    /"delivered_orders":0,"cancelled_orders":\{"\$gte":3\}/,
  );
});

test("status, source, success rate, and product filters reach backend matches", () => {
  const sourceId = "507f1f77bcf86cd799439011";
  const productId = "507f191e810c19729de860ea";
  const text = pipelineText({
    order_status_filter: "completed",
    order_source_filter: sourceId,
    courier_success_rate: "gt_80",
    product_ids: productId,
  });

  assert.match(text, /"orders\.order_status":"completed"/);
  assert.match(text, new RegExp(`"orders\\.order_source":"${sourceId}"`));
  assert.match(text, /"courier_success_rate":\{"\$gt":80\}/);
  assert.match(text, new RegExp(`"purchased_product_ids":\\{\"\\$in\":\\[\"${productId}`));
});
