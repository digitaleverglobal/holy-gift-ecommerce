import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequestQueue } from "./requestQueue";
import { loadOrderDetails } from "./loadOrderDetails";
import {
  parseDetailIds,
  splitFacetPipeline,
  summarizeOrderFacet,
} from "../server/summaryOrders";
import { idsToLoad, mergeSourceRows } from "../hooks/useProgressiveOrders";
import type { OrderDetailsProps } from "../types";

test("detail IDs are bounded and reject empty/malformed input", () => {
  const id = "a".repeat(24);
  assert.equal(parseDetailIds(null), null);
  assert.deepEqual(parseDetailIds(`${id},${id}`), [id]);
  const hundred = Array.from({ length: 100 }, (_, index) =>
    index.toString(16).padStart(24, "0"),
  );
  assert.equal(parseDetailIds(hundred.join(","))!.length, 100);
  for (const value of ["", "bad", [...hundred, id].join(",")])
    assert.throws(() => parseDetailIds(value));
});

test("a router.refresh() during detail loading keeps rows pending instead of freezing them as invoice-only", () => {
  const id = "a".repeat(24);
  const stub = {
    _id: id,
    items: [],
    details_pending: true,
  } as unknown as OrderDetailsProps;
  const summarySource = [stub];
  const cachedRows = mergeSourceRows(summarySource, {});

  // Second server list (router.refresh / filter change) while details are
  // still loading — the cached row is still a summary stub.
  const merged = mergeSourceRows([{ ...stub }], cachedRows);
  assert.equal(merged[id].details_pending, true);

  // Once real details are cached, a refresh keeps them and clears the flag.
  const loadedRows = {
    [id]: {
      _id: id,
      items: [{ quantity: 1 }],
      details_pending: false,
    } as unknown as OrderDetailsProps,
  };
  const refreshed = mergeSourceRows([{ ...stub }], loadedRows);
  assert.equal(refreshed[id].details_pending, false);
  assert.deepEqual(refreshed[id].items, [{ quantity: 1 }]);
});

test("summary keeps count and filter stages and removes only deferred display data", () => {
  const stages = [
    { $sort: { createdAt: -1 } },
    { $skip: 20 },
    { $limit: 20 },
    { $lookup: { from: "customers", as: "customer_full" } },
    { $lookup: { from: "orderitems", as: "items" } },
    { $lookup: { from: "ordernotes", as: "staff_notes" } },
    { $addFields: { staff_note: { $arrayElemAt: ["$staff_notes", 0] } } },
  ];
  const metadata = [{ $count: "total" }];
  const result = summarizeOrderFacet({ $facet: { metadata, data: stages } });
  assert.equal(result.$facet.metadata, metadata);
  assert.deepEqual(result.$facet.data.slice(0, 4), stages.slice(0, 4));
  assert.deepEqual(result.$facet.data.at(-1), {
    $set: { items: [], details_pending: true },
  });
  assert.equal(stages.length, 7);
});

test("facet pipeline splits into count and page queries that both keep the filter", () => {
  const match = { $match: { order_status: "pending" } };
  const search = { $lookup: { from: "customers", as: "customer" } };
  const metadata = [{ $count: "total" }];
  const data = [
    { $sort: { createdAt: -1, _id: -1 } },
    { $skip: 0 },
    { $limit: 10 },
    { $lookup: { from: "admins", as: "assigned_to" } },
  ];
  const { countPipeline, dataPipeline } = splitFacetPipeline([
    match,
    search,
    { $facet: { metadata, data } },
  ]);
  assert.deepEqual(countPipeline, [match, search, ...metadata]);
  // The sort must follow the filter directly so MongoDB can use the index.
  assert.deepEqual(dataPipeline, [match, search, ...data]);
  assert.throws(() => splitFacetPipeline([match]));
});

test("queue limits concurrency and skips cancelled work before it starts", async () => {
  const run = createRequestQueue(1);
  const first = new AbortController();
  const cancelled = new AbortController();
  let release!: () => void;
  const active = run(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
    first.signal,
  );
  const waiting = run(
    async () => assert.fail("Cancelled work started"),
    cancelled.signal,
  );
  const rejection = assert.rejects(waiting, { name: "AbortError" });
  cancelled.abort();
  await rejection;
  release();
  await active;
  assert.equal(await run(async () => 7, first.signal), 7);
});

test("bulk detail loading includes offscreen IDs in bounded batches and restores selection order", async () => {
  const originalFetch = globalThis.fetch;
  const ids = Array.from({ length: 205 }, (_, index) =>
    index.toString(16).padStart(24, "0"),
  );
  const requests: string[][] = [];
  const progress: number[] = [];
  globalThis.fetch = async (url, options) => {
    const search = new URL(String(url), "http://localhost").searchParams;
    const batch = search.get("detailIds")!.split(",");
    requests.push(batch);
    assert.equal(search.get("limit"), String(batch.length));
    assert.equal(options?.cache, "no-store");
    return Response.json({
      data: {
        data: batch
          .toReversed()
          .map((_id) => ({ _id, items: [{ quantity: 1 }] })),
      },
    });
  };
  try {
    const result = await loadOrderDetails(
      ids,
      new AbortController().signal,
      (loaded, total) => {
        assert.equal(total, 205);
        progress.push(loaded);
      },
    );
    assert.deepEqual(
      result.map((row) => row._id),
      ids,
    );
    assert.deepEqual(
      requests.map((batch) => batch.length),
      [100, 100, 5],
    );
    // One report per batch, ending with everything loaded
    assert.deepEqual(progress, [100, 200, 205]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("one failed detail batch fails the whole read and stops batches that have not started", async () => {
  const originalFetch = globalThis.fetch;
  const ids = Array.from({ length: 450 }, (_, index) =>
    index.toString(16).padStart(24, "0"),
  );
  let requests = 0;
  globalThis.fetch = async () => {
    requests++;
    return new Response(null, { status: 500 });
  };
  try {
    await assert.rejects(
      loadOrderDetails(ids, new AbortController().signal),
      /Unable to load complete orders/,
    );
    // Two run at a time; the three still queued never start
    assert.equal(requests, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("missing or partial details prevent completion instead of silently printing/exporting partial orders", async () => {
  const originalFetch = globalThis.fetch;
  const id = "a".repeat(24);
  try {
    for (const rows of [
      [],
      [{ _id: id, items: [], details_pending: true }],
      [{ _id: "b".repeat(24), items: [] }],
    ]) {
      globalThis.fetch = async () => Response.json({ data: { data: rows } });
      await assert.rejects(
        loadOrderDetails([id], new AbortController().signal),
        /no longer available/,
      );
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("a page change cancelling a bulk read prevents completion even if a response arrives", async () => {
  const originalFetch = globalThis.fetch;
  const controller = new AbortController();
  const id = "a".repeat(24);
  globalThis.fetch = async () => {
    controller.abort();
    return Response.json({ data: { data: [{ _id: id, items: [] }] } });
  };
  try {
    await assert.rejects(loadOrderDetails([id], controller.signal), {
      name: "AbortError",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("scrolling back never re-requests loaded, in-flight or failed rows", () => {
  const pending = new Set(["a", "b", "c", "d"]);
  const loaded = { a: {} };
  const skip = new Set(["b", "c"]); // b in flight, c failed (awaiting Retry)
  assert.deepEqual(idsToLoad(["a", "b", "c", "d", "e"], pending, loaded, skip), [
    "d",
  ]);
});
