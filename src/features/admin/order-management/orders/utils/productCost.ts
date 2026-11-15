/** Product cost of one order: quantity × the variant's cost (unit_price). */
export interface OrderProductCost {
  cost: number;
  /** Items with no cost on record (unmapped store items, or no unit_price). */
  itemsWithoutCost: number;
}

/**
 * The export cell. A plain number when every item has a cost, so the column
 * sums in Excel; otherwise the partial total says it is partial rather than
 * passing as the real cost.
 */
export function formatProductCostCell(
  value: OrderProductCost | undefined,
): number | string {
  if (!value) return "";
  if (value.itemsWithoutCost === 0) return value.cost;
  const label = value.itemsWithoutCost === 1 ? "item" : "items";
  return `${value.cost} (+${value.itemsWithoutCost} ${label} without cost)`;
}
