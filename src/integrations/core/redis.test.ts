import { test } from "node:test";
import assert from "node:assert/strict";
import { redisNamespace } from "./redis";

test("redis namespace defaults to holy-gift, so existing keys and queues keep working", () => {
  assert.equal(redisNamespace(undefined), "holy-gift");
  assert.equal(redisNamespace(""), "holy-gift");
  assert.equal(redisNamespace("   "), "holy-gift");
});

test("redis namespace comes from REDIS_NAMESPACE when set", () => {
  assert.equal(redisNamespace("kafela"), "kafela");
  assert.equal(redisNamespace(" kafela-mart "), "kafela-mart");
});

test("redis namespace rejects values that would break key prefixes", () => {
  for (const bad of ["kafela:mart", "kafela mart", "-kafela", "kafela*"]) {
    assert.throws(() => redisNamespace(bad), /REDIS_NAMESPACE/);
  }
});
