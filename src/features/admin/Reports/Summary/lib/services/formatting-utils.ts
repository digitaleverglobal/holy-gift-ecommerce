export function formatCurrency(amount: number): string {
  return `${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Tk`;
}

export function formatOrderCount(count: number): string {
  return `${count} ${count === 1 ? "Order" : "Orders"}`;
}

export function formatUnitCount(count: number): string {
  return `${count} ${count === 1 ? "Unit" : "Units"}`;
}

export function formatPercentage(value: number): string {
  return value.toFixed(2);
}

export function calculateSuccessRate(
  completedDelivered: number,
  totalOrders: number
): number {
  if (totalOrders === 0) return 0;
  return (completedDelivered / totalOrders) * 100;
}
