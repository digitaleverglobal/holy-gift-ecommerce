/**
 * Create-order price & discount rules (no I/O, so they are unit-testable).
 *
 * - Without ORDER_CUSTOMER_PRODUCT_PRICE every item must be sold at the
 *   variant's current list price: special price if set, else regular — the
 *   same rule the create form uses when a product is added.
 * - Without ORDER_DISCOUNT_OPTION no item discount and no order-level
 *   discount is allowed. Coupons are separate and not affected.
 */

export interface OrderLineForRules {
  variantId: string;
  name: string;
  unitPrice: number;
  discount?: number;
}

export interface PriceDiscountRights {
  canChangePrice: boolean;
  canGiveDiscount: boolean;
}

/** Prices are compared in taka; anything closer than this is "the same". */
const PRICE_TOLERANCE = 0.009;

export function listPrice(variant: {
  regular_price?: number | null;
  special_price?: number | null;
}): number {
  return variant.special_price && variant.special_price > 0
    ? variant.special_price
    : (variant.regular_price ?? 0);
}

/** The reason the order must be rejected, or null when it is allowed. */
export function priceOrDiscountViolation(
  order: { products: OrderLineForRules[]; discountAmount?: number },
  rights: PriceDiscountRights,
  /** variantId → current list price; unknown variants are skipped here */
  listPriceById: Map<string, number>,
): string | null {
  if (!rights.canGiveDiscount) {
    const discounted =
      (order.discountAmount || 0) > 0 ||
      order.products.some((p) => (p.discount || 0) > 0);
    if (discounted) {
      return "You don't have permission to give a discount on an order.";
    }
  }

  if (!rights.canChangePrice) {
    for (const line of order.products) {
      const expected = listPriceById.get(String(line.variantId));
      if (expected === undefined) continue;
      if (Math.abs(line.unitPrice - expected) > PRICE_TOLERANCE) {
        return (
          `You don't have permission to change product prices ` +
          `(${line.name}: ৳${expected} is the current price). ` +
          "If the price was just updated, remove and re-add the product."
        );
      }
    }
  }

  return null;
}
