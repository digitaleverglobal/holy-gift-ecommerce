import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildCustomerAnalyticsPipeline,
  customerAnalyticsQuerySchema,
} from "./customerAnalytics";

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
