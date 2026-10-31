import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ORDER_CHUNK_SIZE,
  appendUniqueRows,
  buildChunkQuery,
  expectedPageRows,
  nextChunk,
} from "./chunkedOrders";
import { withStaleTail } from "../hooks/useChunkedOrders";

test("expected rows are capped by the limit and by what is left in total", () => {
  assert.equal(expectedPageRows(12000, 1, 5000), 5000);
  assert.equal(expectedPageRows(12000, 3, 5000), 2000);
  assert.equal(expectedPageRows(800, 1, 5000), 800);
  assert.equal(expectedPageRows(800, 2, 5000), 0);
});

test("chunks walk the page window in ORDER_CHUNK_SIZE steps", () => {
  const page = 2;
  const limit = 2000;
  const expected = 2000;
  const offsets: Array<{ offset: number; limit: number }> = [];
  let fetched = ORDER_CHUNK_SIZE; // first chunk rendered by the server
  for (let chunk; (chunk = nextChunk({ page, limit, expected, fetched })); ) {
    offsets.push(chunk);
    fetched += chunk.limit;
  }
  assert.deepEqual(offsets, [
    { offset: 2500, limit: 500 },
    { offset: 3000, limit: 500 },
    { offset: 3500, limit: 500 },
  ]);
});

test("the last chunk only requests the remaining rows", () => {
  assert.deepEqual(
    nextChunk({ page: 1, limit: 5000, expected: 1234, fetched: 1000 }),
    { offset: 1000, limit: 234 },
  );
  assert.equal(
    nextChunk({ page: 1, limit: 5000, expected: 1234, fetched: 1234 }),
    null,
  );
});

test("chunk query keeps filters and page, and replaces limit/offset", () => {
  const query = new URLSearchParams(
    buildChunkQuery("status=pending&page=3&limit=5000&q=a%20b", {
      offset: 10500,
      limit: 500,
    }),
  );
  assert.equal(query.get("status"), "pending");
  assert.equal(query.get("q"), "a b");
  assert.equal(query.get("page"), "3");
  assert.equal(query.get("limit"), "500");
  assert.equal(query.get("offset"), "10500");
  assert.equal(query.get("view"), "summary");
});

test("rows repeated by a shifted offset are appended only once", () => {
  const rows = [{ _id: "a" }, { _id: "b" }];
  const merged = appendUniqueRows(rows, [{ _id: "b" }, { _id: "c" }]);
  assert.deepEqual(
    merged.map((row) => row._id),
    ["a", "b", "c"],
  );
  assert.equal(appendUniqueRows(rows, [{ _id: "a" }]), rows);
});

test("a refresh shows old rows past the reloaded part until their chunk returns", () => {
  const stale = ["a", "b", "c", "d"].map((_id) => ({ _id }));
  // First chunk reloaded 2 rows; "x" is new and "a" moved down one place.
  const rows = [{ _id: "x" }, { _id: "a" }];
  assert.deepEqual(
    withStaleTail(rows, stale, 2).map((row) => row._id),
    ["x", "a", "c", "d"],
  );
  assert.equal(withStaleTail(rows, stale, 4), rows);
});
