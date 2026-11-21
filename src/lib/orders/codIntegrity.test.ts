import { test } from "node:test";
import assert from "node:assert/strict";
import { getCodIntegrityError } from "./codIntegrity";

test("blocks an abandoned online pre-payment (paid 0, due 0) - order 1018766", () => {
  const err = getCodIntegrityError({
    invoice_id: "1018766",
    grand_total: 1030,
    paid_amount: 0,
    due_amount: 0,
  });
  assert.ok(err);
  assert.match(err!, /1018766/);
  assert.match(err!, /collect 0 instead of 1030/);
});

test("allows a normal unpaid COD order", () => {
  assert.equal(
    getCodIntegrityError({ grand_total: 1030, paid_amount: 0, due_amount: 1030 }),
    null,
  );
});

test("allows a fully prepaid order with COD 0", () => {
  assert.equal(
    getCodIntegrityError({ grand_total: 1030, paid_amount: 1030, due_amount: 0 }),
    null,
  );
});

test("allows a partially paid order", () => {
  assert.equal(
    getCodIntegrityError({ grand_total: 1729, paid_amount: 130, due_amount: 1599 }),
    null,
  );
});

test("tolerates paisa rounding", () => {
  assert.equal(
    getCodIntegrityError({ grand_total: 100, paid_amount: 33.33, due_amount: 66.66 }),
    null,
  );
});

test("blocks advance not counted in paid (admin-create legacy bug)", () => {
  assert.ok(
    getCodIntegrityError({ grand_total: 1729, paid_amount: 1599, due_amount: 0 }),
  );
});

test("blocks negative amounts", () => {
  assert.ok(
    getCodIntegrityError({ grand_total: 500, paid_amount: 600, due_amount: -100 }),
  );
});

test("treats missing fields as 0", () => {
  assert.ok(getCodIntegrityError({ grand_total: 500 }));
  assert.equal(getCodIntegrityError({}), null);
});
