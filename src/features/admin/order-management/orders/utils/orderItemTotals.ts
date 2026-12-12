// Cross-sell modes for the Order Items dialog. A single mode value is what
// makes "Exclude Cross Sell" and "Only Cross Sell" mutually exclusive — there
// is no state in which both can be on.
export type CrossSellMode = "all" | "exclude" | "only";

/** One product variant inside the currently filtered orders. */
export interface OrderItemRow {
  _id: string;
  title: string;
  sku: string;
  attributes: string;
  image: string | null;
  available_quantity: number;
  regular_price?: number;
  special_price?: number;
  // Purchase cost per unit. Absent unless the viewer may see purchase costs.
  unit_price?: number;
  // Every item of this variant
  item_count: number;
  order_count: number;
  order_quantity: number;
  amount: number;
  discount: number;
  after_discount: number;
  // ...of which the cross-sell ones
  cross_item_count: number;
  cross_order_count: number;
  non_cross_order_count: number;
  cross_order_quantity: number;
  cross_amount: number;
  cross_discount: number;
  cross_after_discount: number;
}

/** The numbers shown for a row under the selected cross-sell mode. */
export interface RowView {
  itemCount: number;
  orderCount: number;
  quantity: number;
  amount: number;
  discount: number;
  afterDiscount: number;
}

/**
 * Each row carries its totals and the cross-sell share of those totals, so all
 * three modes are answered from one query — switching modes never refetches.
 */
export function viewRow(row: OrderItemRow, mode: CrossSellMode): RowView {
  if (mode === "only") {
    return {
      itemCount: row.cross_item_count,
      orderCount: row.cross_order_count,
      quantity: row.cross_order_quantity,
      amount: row.cross_amount,
      discount: row.cross_discount,
      afterDiscount: row.cross_after_discount,
    };
  }
  if (mode === "exclude") {
    return {
      itemCount: row.item_count - row.cross_item_count,
      // Counted server-side: an order can hold both kinds of item for the same
      // variant, so this is not order_count minus cross_order_count.
      orderCount: row.non_cross_order_count,
      quantity: row.order_quantity - row.cross_order_quantity,
      amount: row.amount - row.cross_amount,
      discount: row.discount - row.cross_discount,
      afterDiscount: row.after_discount - row.cross_after_discount,
    };
  }
  return {
    itemCount: row.item_count,
    orderCount: row.order_count,
    quantity: row.order_quantity,
    amount: row.amount,
    discount: row.discount,
    afterDiscount: row.after_discount,
  };
}

/**
 * Product cost of a row under the mode: the quantity shown for that mode times
 * the variant's unit cost. Zero when the cost was not sent to this viewer.
 */
export function productCostOf(row: OrderItemRow, mode: CrossSellMode): number {
  return viewRow(row, mode).quantity * (row.unit_price ?? 0);
}

export interface OrderItemColumnTotals {
  quantity: number;
  amount: number;
  cost: number;
  discount: number;
  afterDiscount: number;
  itemCount: number;
}

/**
 * Column totals for exactly the rows on screen — callers pass the rows after
 * the cross-sell mode and the product search have been applied.
 */
export function sumOrderItemRows(
  rows: OrderItemRow[],
  mode: CrossSellMode,
): OrderItemColumnTotals {
  return rows.reduce<OrderItemColumnTotals>(
    (acc, row) => {
      const view = viewRow(row, mode);
      acc.quantity += view.quantity;
      acc.amount += view.amount;
      acc.cost += productCostOf(row, mode);
      acc.discount += view.discount;
      acc.afterDiscount += view.afterDiscount;
      acc.itemCount += view.itemCount;
      return acc;
    },
    {
      quantity: 0,
      amount: 0,
      cost: 0,
      discount: 0,
      afterDiscount: 0,
      itemCount: 0,
    },
  );
}

/** Rows a mode should display: those that still have items in that mode. */
export function filterOrderItemRows(
  rows: OrderItemRow[],
  mode: CrossSellMode,
  search: string,
): OrderItemRow[] {
  const keyword = search.trim().toLowerCase();
  return rows.filter((row) => {
    if (mode !== "all" && viewRow(row, mode).itemCount <= 0) return false;
    if (!keyword) return true;
    return (
      row.title?.toLowerCase().includes(keyword) ||
      row.sku?.toLowerCase().includes(keyword) ||
      row.attributes?.toLowerCase().includes(keyword)
    );
  });
}
