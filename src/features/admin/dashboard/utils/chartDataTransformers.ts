import { BasePieChartData } from "../chart/PieDonutChart";

// Status display names mapping
const STATUS_DISPLAY_NAMES: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  in_courier: "In Courier",
  delivered: "Delivered",
  completed: "Completed",
  cancelled: "Cancelled",
  returned: "Returned",
  partially_returned: "Partially Returned",
  pending_return: "Pending Return",
  hold: "Hold",
  refunded: "Refunded",
};

// Status colors mapping
const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", // amber-500
  confirmed: "#10b981", // emerald-500
  processing: "#3b82f6", // blue-500
  in_courier: "#8b5cf6", // violet-500
  delivered: "#06b6d4", // cyan-500
  completed: "#22c55e", // green-500
  cancelled: "#ef4444", // red-500
  returned: "#f97316", // orange-500
  partially_returned: "#fb923c", // orange-400
  pending_return: "#fdba74", // orange-300
  hold: "#6b7280", // gray-500
  refunded: "#ec4899", // pink-500
};

/**
 * Transform status distribution data for pie chart
 */
export function transformStatusDistributionForChart(
  statusDistribution: Record<string, number>
): BasePieChartData[] {
  return Object.entries(statusDistribution)
    .filter(([_, count]) => count > 0) // Only include statuses with orders
    .map(([status, count]) => ({
      name:
        STATUS_DISPLAY_NAMES[status] ||
        status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      value: count,
      color: STATUS_COLORS[status] || "#64748b", // Default gray-500
    }))
    .sort((a, b) => b.value - a.value); // Sort by count descending
}

/**
 * Format status name for display
 */
/**
 * Format status name for display
 */
export function formatStatusName(status: string): string {
  return (
    STATUS_DISPLAY_NAMES[status] ||
    status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  );
}

// Order source colors mapping
const ORDER_SOURCE_COLORS: Record<string, string> = {
  Facebook: "#1877f2", // Facebook blue
  WhatsApp: "#25d366", // WhatsApp green
  Instagram: "#e4405f", // Instagram pink
  Website: "#6366f1", // Indigo
  "Phone Call": "#10b981", // Emerald
  Messenger: "#0084ff", // Messenger blue
  TikTok: "#000000", // Black
  YouTube: "#ff0000", // Red
  Google: "#4285f4", // Google blue
  Referral: "#f59e0b", // Amber
  Direct: "#8b5cf6", // Purple
  Other: "#6b7280", // Gray
  "Unknown Source": "#9ca3af", // Gray-400
  "Wordpress Website": "#21759b", // WordPress blue
  "FB Group": "#42b883", // Vue green
  "Mobile Call": "#06d6a0", // Teal
  POS: "#f72585", // Pink
  "Failed Orders": "#dc2626", // Red
  "Other Source": "#64748b", // Slate
};

/**
 * Transform order source distribution data for pie chart
 */
export function transformOrderSourceForChart(
  orderSourceDistribution: Record<string, number>
): BasePieChartData[] {
  return Object.entries(orderSourceDistribution)
    .filter(([_, count]) => count > 0) // Only include sources with orders
    .map(([source, count]) => ({
      name: source,
      value: count,
      color: ORDER_SOURCE_COLORS[source] || "#64748b", // Default gray-500
    }))
    .sort((a, b) => b.value - a.value); // Sort by count descending
}

// District colors - using a variety of colors for different districts
const DISTRICT_COLORS: string[] = [
  "#f59e0b", // amber-500
  "#10b981", // emerald-500
  "#3b82f6", // blue-500
  "#8b5cf6", // violet-500
  "#06b6d4", // cyan-500
  "#22c55e", // green-500
  "#f97316", // orange-500
  "#ec4899", // pink-500
  "#84cc16", // lime-500
  "#6366f1", // indigo-500
];

/**
 * Transform district distribution data for bar chart
 */
export function transformDistrictDistributionForChart(
  districtDistribution: Array<{
    district: string;
    count: number;
    totalAmount: number;
  }>
): Array<{
  name: string;
  value: number;
  totalAmount: number;
  color: string;
}> {
  return districtDistribution.map((item, index) => ({
    name: item.district || "Unknown District",
    value: item.count,
    totalAmount: item.totalAmount,
    color: DISTRICT_COLORS[index % DISTRICT_COLORS.length],
  }));
}
