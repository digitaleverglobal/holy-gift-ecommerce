import assert from "node:assert/strict";
import { test } from "node:test";
import { exactInvoicePattern } from "./quickSearchMatch";

const matches = (query: string, invoiceId: string) =>
  new RegExp(exactInvoicePattern(query), "i").test(invoiceId);

test("matches the invoice number with or without its prefix", () => {
  assert.equal(matches("1000123", "1000123"), true);
  assert.equal(matches("1000123", "HG-1000123"), true);
  assert.equal(matches("1000123", "ORD-1000123"), true);
  assert.equal(matches("hg-1000123", "HG-1000123"), true);
});

test("does not match other invoices that merely contain the digits", () => {
  assert.equal(matches("123456", "1234567"), false);
  assert.equal(matches("123456", "HG-9123456"), false);
  assert.equal(matches("123456", "HG-123456-2"), false);
  assert.equal(matches("HG-123456", "XY-123456"), false);
});

test("treats regex characters in the query literally", () => {
  assert.equal(matches("HG.1", "HGX1"), false);
  assert.equal(matches("(1)", "(1)"), true);
});
