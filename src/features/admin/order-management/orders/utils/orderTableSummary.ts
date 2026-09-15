import type { OrderDetailsProps } from "../types";

export type OrderTableSummary = {
  productTotal: number;
  shipping: number;
  discount: number;
  grandTotal: number;
  paid: number;
  due: number;
  returnAmount: number;
  returnDiscount: number;
};

const amount = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const returnStatuses = new Set([
  "returned",
  "partially_returned",
  "pending_return",
  "damaged",
  "damage",
]);

export function calculateOrderTableSummary(
  orders: OrderDetailsProps[],
): OrderTableSummary {
  return orders.reduce<OrderTableSummary>(
    (summary, order) => {
      const discount =
        amount(order.discount_amount) + amount(order.coupon_discount_amount);
      const isReturned =
        amount(order.return_amount) > 0 ||
        returnStatuses.has(order.order_status?.toLowerCase());

      summary.productTotal += amount(order.subtotal);
      summary.shipping += amount(order.shipping_charge);
      summary.discount += discount;
      summary.grandTotal += amount(order.grand_total);
      summary.paid += amount(order.paid_amount);
      summary.due += amount(order.due_amount);
      summary.returnAmount += amount(order.return_amount);
      if (isReturned) summary.returnDiscount += discount;
      return summary;
    },
    {
      productTotal: 0,
      shipping: 0,
      discount: 0,
      grandTotal: 0,
      paid: 0,
      due: 0,
      returnAmount: 0,
      returnDiscount: 0,
    },
  );
}

