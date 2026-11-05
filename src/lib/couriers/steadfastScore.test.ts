import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasSteadfastApiKeys,
  parseSteadfastScore,
  toSteadfastPhone,
} from "./steadfastScore";

const sample = {
  status: 200,
  phone: "01712345678",
  delivery_ratio: 92,
  cancellation_ratio: 7,
  volume_band: "high",
  volume_range: "50+",
  delivered_count: 58,
  cancelled_count: 5,
  total_reports: 0,
  fraud_categories: [],
  score: null,
  level: null,
  reasons: [],
  scoring_disabled: true,
  doubtful_reports: false,
};

test("counts become total / success / failed", () => {
  const result = parseSteadfastScore(sample);
  assert.equal(result.total, 63);
  assert.equal(result.success, 58);
  assert.equal(result.failed, 5);
  assert.equal(result.deliveryRatio, 92);
  assert.equal(result.volumeRange, "50+");
  assert.equal(result.error, undefined);
});

test("hidden counts stay null, never zero", () => {
  const result = parseSteadfastScore({
    ...sample,
    delivered_count: null,
    cancelled_count: null,
  });
  assert.equal(result.total, null);
  assert.equal(result.success, null);
  assert.match(result.error ?? "", /delivered 92%/);
});

test("a number with no finished parcels is unknown, not clean", () => {
  const result = parseSteadfastScore({
    ...sample,
    delivery_ratio: null,
    cancellation_ratio: null,
    volume_range: null,
    delivered_count: null,
    cancelled_count: null,
  });
  assert.equal(result.total, null);
  assert.equal(result.deliveryRatio, null);
  assert.match(result.error ?? "", /No finished/);
});

test("zero counts are real zeros", () => {
  const result = parseSteadfastScore({
    ...sample,
    delivered_count: 0,
    cancelled_count: 0,
  });
  assert.equal(result.total, 0);
  assert.equal(result.error, undefined);
});

test("phone numbers are sent as 01XXXXXXXXX", () => {
  assert.equal(toSteadfastPhone("01712345678"), "01712345678");
  assert.equal(toSteadfastPhone("+8801712345678"), "01712345678");
  assert.equal(toSteadfastPhone("8801712345678"), "01712345678");
  assert.equal(toSteadfastPhone("017-1234 5678"), "01712345678");
});

test("API mode needs both keys", () => {
  assert.equal(hasSteadfastApiKeys({ apiKey: "a", secretKey: "b" }), true);
  assert.equal(hasSteadfastApiKeys({ apiKey: "a" }), false);
  assert.equal(hasSteadfastApiKeys({ email: "x@y.z", password: "p" }), false);
  assert.equal(hasSteadfastApiKeys(null), false);
});
