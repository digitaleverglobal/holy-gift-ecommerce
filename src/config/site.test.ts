import { test } from "node:test";
import assert from "node:assert/strict";
import { siteDisplayAddress, siteUrl } from "./site";

test("site URL falls back to Holy Gift when NEXT_PUBLIC_BASE_URL is unset", () => {
  assert.equal(siteUrl(undefined), "https://holygift.com.bd");
  assert.equal(siteUrl("  "), "https://holygift.com.bd");
});

test("site URL comes from NEXT_PUBLIC_BASE_URL without a trailing slash", () => {
  assert.equal(siteUrl("https://kafelamart.com/"), "https://kafelamart.com");
  assert.equal(
    siteUrl("https://www.holygift.com.bd"),
    "https://www.holygift.com.bd",
  );
});

test("printed address keeps the www form the invoices always showed", () => {
  assert.equal(siteDisplayAddress(undefined), "www.holygift.com.bd");
  assert.equal(
    siteDisplayAddress("https://kafelamart.com"),
    "www.kafelamart.com",
  );
  assert.equal(
    siteDisplayAddress("https://www.holygift.com.bd/"),
    "www.holygift.com.bd",
  );
});
