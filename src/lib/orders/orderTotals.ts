// ═══════════════════════════════════════════════════════════════
// ORDER TOTALS
// ═══════════════════════════════════════════════════════════════
// One place where an order's money is worked out, so every entry point
// (cart checkout, product page, landing page, quick order) and every
// payment method lands on the same number.
//
// This exists because the arithmetic used to live inline in the order
// route and partly in the browser: each client decided for itself
// whether the subtotal it sent already had the coupon taken off. They
// disagreed, so product-page orders silently dropped the coupon and
// charged more than the checkout had quoted.
//
// Every input here must be server-derived. Nothing a browser sends about
// an amount should reach this function.

export interface OrderTotalsInput {
  /** Merchandise total priced from the database. */
  merchandiseSubtotal: number;
  couponDiscount: number;
  offerDiscount: number;
  /** Server-recomputed Spin & Win discount. */
  spinDiscount: number;
  baseDeliveryCharge: number;
  /** True when anything at all has waived delivery. */
  freeDelivery: boolean;
  /**
   * Advance payment required by the product/gateway rules, before it is
   * capped against the order's actual worth.
   */
  advancePayment: number;
}

export interface OrderTotals {
  /** After coupon and offer, before the spin reward. */
  discountedSubtotal: number;
  /** After every discount. What gets stored as the order subtotal. */
  subtotal: number;
  shippingCharge: number;
  grandTotal: number;
  advancePayment: number;
  dueAmount: number;
}

/** Rounds to paisa so repeated subtraction can't drift. */
const money = (value: number) =>
  Math.max(0, Math.round((Number(value) || 0) * 100) / 100);

export function calculateOrderTotals(input: OrderTotalsInput): OrderTotals {
  const merchandise = money(input.merchandiseSubtotal);

  // Discounts are clamped in sequence so their sum can never exceed the
  // goods — two generous discounts must not produce a negative order.
  const coupon = Math.min(money(input.couponDiscount), merchandise);
  const offer = Math.min(money(input.offerDiscount), merchandise - coupon);
  const discountedSubtotal = money(merchandise - coupon - offer);

  const spin = Math.min(money(input.spinDiscount), discountedSubtotal);
  const subtotal = money(discountedSubtotal - spin);

  const shippingCharge = input.freeDelivery
    ? 0
    : money(input.baseDeliveryCharge);
  const grandTotal = money(subtotal + shippingCharge);

  // A reward can drop the total below the configured advance (a free
  // product, for instance) — never ask for more than the order is worth.
  const advancePayment = Math.min(money(input.advancePayment), grandTotal);
  const dueAmount = money(grandTotal - advancePayment);

  return {
    discountedSubtotal,
    subtotal,
    shippingCharge,
    grandTotal,
    advancePayment,
    dueAmount,
  };
}
