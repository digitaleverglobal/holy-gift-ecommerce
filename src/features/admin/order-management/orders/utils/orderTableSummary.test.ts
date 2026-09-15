import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderDetailsProps } from "../types";
import { calculateOrderTableSummary } from "./orderTableSummary";

test("summarizes monetary values for the visible table rows", () => {
  const orders = [
    {
      subtotal: 1000,
      shipping_charge: 80,
      discount_amount: 100,
      coupon_discount_amount: 20,
      grand_total: 960,
      paid_amount: 200,
      due_amount: 760,
      return_amount: 0,
      order_status: "confirmed",
    },
    {
      subtotal: "500",
      shipping_charge: 60,
      discount_amount: 50,
      coupon_discount_amount: 0,
      grand_total: 510,
      paid_amount: 510,
      due_amount: 0,
      return_amount: 200,
      order_status: "partially_returned",
    },
  ] as unknown as OrderDetailsProps[];

  assert.deepEqual(calculateOrderTableSummary(orders), {
    productTotal: 1500,
    shipping: 140,
    discount: 170,
    grandTotal: 1470,
    paid: 710,
    due: 760,
    returnAmount: 200,
    returnDiscount: 50,
  });
});

test("invalid and missing monetary values do not corrupt totals", () => {
  const orders = [
    {
      subtotal: undefined,
      grand_total: "invalid",
      order_status: "pending",
    },
  ] as unknown as OrderDetailsProps[];

  assert.deepEqual(calculateOrderTableSummary(orders), {
    productTotal: 0,
    shipping: 0,
    discount: 0,
    grandTotal: 0,
    paid: 0,
    due: 0,
    returnAmount: 0,
    returnDiscount: 0,
  });
});
