import { test } from "node:test";
import assert from "node:assert/strict";
import { changedFilterKeys, useOrderQueryStore } from "./order-query-store";

const reset = (page: number) =>
  useOrderQueryStore.getState().initializeQuery({
    ref: "all",
    page,
    limit: 10,
    query: "",
    orderTag: ["a"],
  });

test("changing a filter returns to page 1", () => {
  reset(4);
  useOrderQueryStore.getState().setQuery({ orderTag: ["a", "b"] });
  assert.equal(useOrderQueryStore.getState().query.page, 1);

  reset(4);
  useOrderQueryStore.getState().setQuery({ ref: "in_courier" });
  assert.equal(useOrderQueryStore.getState().query.page, 1);
});

test("same values, search, limit and explicit page keep the page", () => {
  reset(4);
  useOrderQueryStore.getState().setQuery({ orderTag: ["a"], ref: "all" });
  assert.equal(useOrderQueryStore.getState().query.page, 4);

  // Synced from the URL by the table, which sets page=1 itself when needed
  useOrderQueryStore.getState().setQuery({ query: "", limit: 50 });
  assert.equal(useOrderQueryStore.getState().query.page, 4);
  assert.equal(useOrderQueryStore.getState().query.limit, 50);

  useOrderQueryStore.getState().setQuery({ ref: "hold", page: 2 });
  assert.equal(useOrderQueryStore.getState().query.page, 2);
});

test("no-op update keeps the same state object", () => {
  reset(1);
  const before = useOrderQueryStore.getState().query;
  useOrderQueryStore.getState().setQuery({ orderTag: ["a"] });
  assert.equal(useOrderQueryStore.getState().query, before);
});

test("changedFilterKeys ignores page, limit and query", () => {
  assert.deepEqual(
    changedFilterKeys({ page: 1, limit: 10, query: "" }, { page: 2, limit: 20, query: "x" }),
    [],
  );
  assert.deepEqual(changedFilterKeys({ district: "" }, { district: "Dhaka" }), ["district"]);
  assert.deepEqual(changedFilterKeys({ courierStatus: [] }, { courierStatus: undefined }), []);
});
