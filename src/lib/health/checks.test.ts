import { test } from "node:test";
import assert from "node:assert/strict";
import { runCheck, summarizeHealth } from "./checks";

test("a check is ok only when it resolves true in time", async () => {
  assert.equal(await runCheck(async () => true, 100), "ok");
  assert.equal(await runCheck(async () => false, 100), "down");
  assert.equal(
    await runCheck(async () => {
      throw new Error("connection refused");
    }, 100),
    "down",
  );
});

test("a hung check is reported down after the timeout", async () => {
  const started = Date.now();
  const state = await runCheck(() => new Promise<boolean>(() => {}), 50);
  assert.equal(state, "down");
  assert.ok(Date.now() - started < 1000);
});

test("health is 503 when any configured dependency is down", () => {
  assert.equal(summarizeHealth({ mongo: "ok", redis: "ok" }).httpStatus, 200);
  assert.equal(
    summarizeHealth({ mongo: "ok", redis: "not_configured" }).httpStatus,
    200,
  );
  assert.equal(summarizeHealth({ mongo: "down", redis: "ok" }).httpStatus, 503);
  assert.equal(summarizeHealth({ mongo: "ok", redis: "down" }).httpStatus, 503);
  assert.deepEqual(summarizeHealth({ mongo: "down", redis: "ok" }).body, {
    status: "error",
    checks: { mongo: "down", redis: "ok" },
  });
});
