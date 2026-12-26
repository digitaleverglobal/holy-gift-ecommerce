import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createServerErrorTracker,
  formatBangladeshPhone,
  isSteadfastServerFailure,
  MAX_CONSECUTIVE_SERVER_ERRORS,
  normalizeOptionalPhone,
} from "./steadfastRules";

test("5xx and timeouts count as server failures; 4xx and success do not", () => {
  assert.equal(isSteadfastServerFailure(500), true);
  assert.equal(isSteadfastServerFailure(503), true);
  assert.equal(isSteadfastServerFailure(408), true);
  assert.equal(isSteadfastServerFailure(200), false);
  assert.equal(isSteadfastServerFailure(400), false);
  assert.equal(isSteadfastServerFailure(401), false);
  assert.equal(isSteadfastServerFailure(undefined), false);
});

test("tracker trips only after an unbroken run of server failures", () => {
  const tracker = createServerErrorTracker(3);
  tracker.record(500);
  tracker.record(500);
  assert.equal(tracker.tripped(), false);
  tracker.record(200); // a success resets the run
  tracker.record(500);
  tracker.record(500);
  assert.equal(tracker.tripped(), false);
  tracker.record(502);
  assert.equal(tracker.tripped(), true);
});

test("client errors do not count toward tripping the breaker", () => {
  const tracker = createServerErrorTracker(2);
  for (let i = 0; i < 10; i++) tracker.record(400);
  assert.equal(tracker.tripped(), false);
});

test("default limit is the exported constant", () => {
  const tracker = createServerErrorTracker();
  for (let i = 0; i < MAX_CONSECUTIVE_SERVER_ERRORS - 1; i++) tracker.record(500);
  assert.equal(tracker.tripped(), false);
  tracker.record(500);
  assert.equal(tracker.tripped(), true);
});

test("phone formatter strips the 880 country code from 13-digit numbers", () => {
  assert.equal(formatBangladeshPhone("+8801852885180"), "01852885180");
  assert.equal(formatBangladeshPhone("8801852885180"), "01852885180");
  assert.equal(formatBangladeshPhone("01852885180"), "01852885180");
  assert.equal(formatBangladeshPhone("+880 1852-885180"), "01852885180");
});

test("malformed optional phone is dropped, not sent", () => {
  assert.equal(normalizeOptionalPhone("0185288518", formatBangladeshPhone), undefined); // 10 digits
  assert.equal(normalizeOptionalPhone("018528851801", formatBangladeshPhone), undefined); // 12 digits
  assert.equal(normalizeOptionalPhone("abc", formatBangladeshPhone), undefined);
});

test("valid optional phone is kept in 11-digit form", () => {
  assert.equal(normalizeOptionalPhone("01852885180", formatBangladeshPhone), "01852885180");
  assert.equal(normalizeOptionalPhone("+8801852885180", formatBangladeshPhone), "01852885180");
});

test("empty optional phone yields undefined", () => {
  assert.equal(normalizeOptionalPhone("", formatBangladeshPhone), undefined);
  assert.equal(normalizeOptionalPhone(null, formatBangladeshPhone), undefined);
  assert.equal(normalizeOptionalPhone(undefined, formatBangladeshPhone), undefined);
});
