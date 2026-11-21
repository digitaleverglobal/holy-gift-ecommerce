// ═══════════════════════════════════════════════════════════════
// COD INTEGRITY
// ═══════════════════════════════════════════════════════════════
// The courier collects `due_amount` on delivery. That is only correct when
// the order's money adds up: paid_amount + due_amount = grand_total.
//
// It used to be possible for an order to hold paid = 0 AND due = 0 (an online
// pre-payment that was chosen at checkout but never completed). Such orders
// were sent to Steadfast/Pathao with COD 0 and delivered for free. Every
// courier send path checks this before creating a consignment.

/** Tolerance for paisa rounding. */
const TOLERANCE = 1;

interface OrderMoney {
  invoice_id?: string | null;
  grand_total?: number | null;
  paid_amount?: number | null;
  due_amount?: number | null;
}

/**
 * Returns a human-readable reason the order must not be sent to a courier,
 * or null when its COD amount can be trusted.
 */
export function getCodIntegrityError(order: OrderMoney): string | null {
  const grand = Number(order.grand_total) || 0;
  const paid = Number(order.paid_amount) || 0;
  const due = Number(order.due_amount) || 0;
  const label = order.invoice_id ? `Order ${order.invoice_id}` : "This order";

  if (due < 0 || paid < 0) {
    return `${label} has a negative paid/due amount (paid ${paid}, due ${due}). Fix the payment before sending to courier.`;
  }

  if (Math.abs(grand - paid - due) > TOLERANCE) {
    return (
      `${label} payment amounts don't add up: grand total ${grand}, paid ${paid}, due ${due}. ` +
      `The courier would collect ${due} instead of ${Math.max(0, grand - paid)}. ` +
      `Correct the payment (add the payment received, or fix the due amount) before sending to courier.`
    );
  }

  return null;
}
