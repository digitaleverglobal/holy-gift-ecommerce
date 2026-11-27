import { test } from "node:test";
import assert from "node:assert/strict";
import { listPrice, priceOrDiscountViolation } from "./priceDiscountRules";

const prices = new Map([
  ["v1", 500],
  ["v2", 1200],
]);
const line = (variantId: string, unitPrice: number, discount = 0) => ({
  variantId,
  name: `Product ${variantId}`,
  unitPrice,
  discount,
});
const NO_RIGHTS = { canChangePrice: false, canGiveDiscount: false };
const ALL_RIGHTS = { canChangePrice: true, canGiveDiscount: true };

test("list price is the special price when set, else the regular price", () => {
  assert.equal(listPrice({ regular_price: 900, special_price: 750 }), 750);
  assert.equal(listPrice({ regular_price: 900, special_price: 0 }), 900);
  assert.equal(listPrice({ regular_price: 900 }), 900);
});

// The production report: employee without ORDER_CUSTOMER_PRODUCT_PRICE could still change price
test("without the price permission, a changed price is rejected", () => {
  const reason = priceOrDiscountViolation(
    { products: [line("v1", 500), line("v2", 999)] },
    NO_RIGHTS,
    prices,
  );
  assert.match(reason ?? "", /permission to change product prices/);
  assert.match(reason ?? "", /Product v2/);
});

test("without the price permission, list prices are accepted", () => {
  assert.equal(
    priceOrDiscountViolation({ products: [line("v1", 500), line("v2", 1200)] }, NO_RIGHTS, prices),
    null,
  );
});

test("a price lowered or raised is rejected, a rounding difference is not", () => {
  assert.notEqual(priceOrDiscountViolation({ products: [line("v1", 501)] }, NO_RIGHTS, prices), null);
  assert.notEqual(priceOrDiscountViolation({ products: [line("v1", 0)] }, NO_RIGHTS, prices), null);
  assert.equal(priceOrDiscountViolation({ products: [line("v1", 500.004)] }, NO_RIGHTS, prices), null);
});

test("with the price permission, any price is accepted", () => {
  assert.equal(
    priceOrDiscountViolation(
      { products: [line("v1", 1)] },
      { canChangePrice: true, canGiveDiscount: false },
      prices,
    ),
    null,
  );
});

test("without the discount permission, an item discount is rejected", () => {
  assert.match(
    priceOrDiscountViolation(
      { products: [line("v1", 500, 50)] },
      { canChangePrice: true, canGiveDiscount: false },
      prices,
    ) ?? "",
    /permission to give a discount/,
  );
});

test("without the discount permission, an order-level discount is rejected", () => {
  assert.match(
    priceOrDiscountViolation(
      { products: [line("v1", 500)], discountAmount: 100 },
      { canChangePrice: true, canGiveDiscount: false },
      prices,
    ) ?? "",
    /permission to give a discount/,
  );
});

test("with both permissions, price and discount changes are accepted", () => {
  assert.equal(
    priceOrDiscountViolation(
      { products: [line("v1", 10, 5)], discountAmount: 3 },
      ALL_RIGHTS,
      prices,
    ),
    null,
  );
});
