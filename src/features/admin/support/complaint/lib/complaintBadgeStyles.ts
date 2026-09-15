// ═══════════════════════════════════════════════════════════════
// COMPLAINT BADGE STYLES
// ═══════════════════════════════════════════════════════════════
// Badge class names for complaint/FCR ticket status, priority and SLA
// priority. Extracted from ComplaintDataTable so any table rendering
// tickets (including the customer history on the order details page)
// renders them identically.

const BASE = "text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
const NEUTRAL = `bg-gray-100 text-gray-800 border-gray-200 ${BASE}`;

export function getComplaintStatusColor(status?: string): string {
  switch (status) {
    case "pending":
      return `bg-orange-100 text-orange-800 border-orange-200 ${BASE}`;
    case "inprogress":
      return `bg-blue-100 text-blue-800 border-blue-200 ${BASE}`;
    case "resolved":
      return `bg-green-100 text-green-800 border-green-200 ${BASE}`;
    case "closed":
      return NEUTRAL;
    default:
      return NEUTRAL;
  }
}

export function getComplaintPriorityColor(priority?: string): string {
  switch (priority) {
    case "high":
      return `bg-red-100 text-red-800 border-red-200 ${BASE}`;
    case "medium":
      return `bg-yellow-100 text-yellow-800 border-yellow-200 ${BASE}`;
    case "low":
      return `bg-green-100 text-green-800 border-green-200 ${BASE}`;
    default:
      return NEUTRAL;
  }
}

export function getComplaintSLAPriorityColor(slaPriority?: string): string {
  switch (slaPriority) {
    case "critical":
      return `bg-red-600 text-white border-red-700 ${BASE}`;
    case "urgent":
      return `bg-orange-500 text-white border-orange-600 ${BASE}`;
    case "normal":
      return `bg-blue-100 text-blue-800 border-blue-200 ${BASE}`;
    default:
      return NEUTRAL;
  }
}

/** Human-readable label for a ticket status. */
export const COMPLAINT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  inprogress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};
