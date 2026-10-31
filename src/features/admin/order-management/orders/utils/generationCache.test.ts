import assert from "node:assert/strict";
import { test } from "node:test";
import { createGenerationCache } from "./generationCache";

test("values survive remounts within one server result", () => {
  const cache = createGenerationCache<string[]>();
  const generation = {};
  cache.set(generation, "order-1", ["note"]);
  assert.deepEqual(cache.get(generation, "order-1"), ["note"]);
  assert.equal(cache.get(generation, "order-2"), undefined);
});

test("a new server result drops values from the previous one", () => {
  const cache = createGenerationCache<string[]>();
  const before = {};
  const after = {};
  cache.set(before, "order-1", ["old"]);
  assert.equal(cache.get(after, "order-1"), undefined);
  cache.set(after, "order-2", ["new"]);
  assert.equal(cache.get(before, "order-1"), undefined);
  assert.deepEqual(cache.get(after, "order-2"), ["new"]);
});

test("without a generation nothing is cached", () => {
  const cache = createGenerationCache<string[]>();
  cache.set(undefined, "order-1", ["note"]);
  assert.equal(cache.get(undefined, "order-1"), undefined);
});
