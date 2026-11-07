import { test } from "node:test";
import assert from "node:assert/strict";
import { filterSelectOptions } from "./filterSelectOptions";

const options = [
  { label: "Gift Box - HG-101", sku: "HG-101", value: "1" },
  { label: "Gift Box - HG-1001", sku: "HG-1001", value: "2" },
  { label: "Gift Box - HG-10-1", sku: "HG-10-1", value: "3", attributes: ["Red"] },
  { label: "Card - HG-201", sku: "HG-201", value: "4" },
];
const values = (list: typeof options) => list.map((o) => o.value);

test("an exact SKU lists only that SKU", () => {
  assert.deepEqual(values(filterSelectOptions(options, "HG-101")), ["1"]);
  assert.deepEqual(values(filterSelectOptions(options, " hg-101 ")), ["1"]);
});

test("no scattered-letter matches", () => {
  // Fuzzy matching would list HG-1001 and HG-10-1 for "HG-11"
  assert.deepEqual(values(filterSelectOptions(options, "HG-11")), []);
});

test("a partial search matches one continuous piece of text", () => {
  assert.deepEqual(values(filterSelectOptions(options, "HG-10")), ["1", "2", "3"]);
  assert.deepEqual(values(filterSelectOptions(options, "card")), ["4"]);
  assert.deepEqual(values(filterSelectOptions(options, "red")), ["3"]);
});

test("an empty search lists everything", () => {
  assert.equal(filterSelectOptions(options, "  ").length, 4);
});

test("options without a SKU still match by label", () => {
  const tags = [{ label: "VIP" }, { label: "VIP Gold" }, { label: "Wholesale" }];
  assert.deepEqual(filterSelectOptions(tags, "vip").map((t) => t.label), ["VIP", "VIP Gold"]);
});
