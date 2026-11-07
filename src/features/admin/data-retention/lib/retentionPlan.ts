/**
 * What the masteradmin data cleanup deletes, and the filter for each.
 *
 * Kept forever (never listed here): setup data (products, customers, admins,
 * roles, settings, templates, couriers, integrations, coupons), accounting
 * (incomes, expenses, purchases and returns, suppliers, payment history,
 * daily profit/loss, incentive reports), spins and rewards, and the cleanup
 * run records themselves.
 *
 * A record is deleted only when it is older than the cutoff, is finished (for
 * modules with a status), and has not changed since the backup started, so
 * every deleted record is in the downloaded backup.
 */

export type RetentionGroup = "orders" | "records" | "logs";

export interface RetentionChild {
  key: string;
  label: string;
  model: string;
  /** Field on the child holding the parent's _id */
  parentField: string;
}

export interface RetentionTarget {
  key: string;
  label: string;
  group: RetentionGroup;
  model: string;
  createdField: string;
  /** Absent when the model has no update timestamp */
  updatedField?: string;
  /** Field + allowed values that mark a record as finished */
  finished?: { field: string; values: "finishedOrderStatuses" | string[] };
  children?: RetentionChild[];
}

export const RETENTION_MONTH_OPTIONS = [3, 6, 12, 24] as const;
export type RetentionMonths = (typeof RETENTION_MONTH_OPTIONS)[number];

/** Order behaviour categories that never change again */
export const FINISHED_ORDER_ACTS_AS = [
  "delivered",
  "completed",
  "cancelled",
  "returned",
  "partially_returned",
  "damaged",
  "hand_delivery_completed",
] as const;

export const RETENTION_TARGETS: RetentionTarget[] = [
  {
    key: "orders",
    label: "Orders (finished only)",
    group: "orders",
    model: "Order",
    createdField: "createdAt",
    updatedField: "updatedAt",
    finished: { field: "order_status", values: "finishedOrderStatuses" },
    children: [
      { key: "orderItems", label: "Order items", model: "OrderItem", parentField: "order_id" },
      { key: "orderNotes", label: "Order notes", model: "OrderNote", parentField: "order_id" },
      { key: "orderPayments", label: "Order payments", model: "OrderPayment", parentField: "order_id" },
      { key: "trackingHistory", label: "Courier tracking history", model: "TrackingHistory", parentField: "order_id" },
      { key: "echoReachCalls", label: "Order IVR confirmation calls", model: "EchoReachIVRCall", parentField: "order_id" },
    ],
  },
  {
    key: "preOrders",
    label: "Pre-orders (finished only)",
    group: "orders",
    model: "PreOrder",
    createdField: "createdAt",
    updatedField: "updatedAt",
    // Pre-orders have a fixed status list, not the order status registry
    finished: {
      field: "order_status",
      values: ["delivered", "completed", "cancelled", "returned", "partially_returned", "damaged", "hand_delivery_completed"],
    },
    children: [
      { key: "preOrderItems", label: "Pre-order items", model: "PreOrderItem", parentField: "order_id" },
    ],
  },
  {
    key: "incompleteOrders",
    label: "Incomplete orders",
    group: "orders",
    model: "IncompleteOrder",
    createdField: "createdAt",
    updatedField: "updatedAt",
    children: [
      { key: "incompleteOrderNotes", label: "Incomplete order notes", model: "IncompleteOrderNote", parentField: "incomplete_order" },
    ],
  },
  {
    key: "followUps",
    label: "Follow-ups (done or negative)",
    group: "records",
    model: "FollowUp",
    createdField: "createdAt",
    updatedField: "updatedAt",
    finished: { field: "status", values: ["done", "negative"] },
  },
  {
    key: "alerts",
    label: "Follow-up alerts (sent, delivered or failed)",
    group: "records",
    model: "Alert",
    createdField: "created_at",
    updatedField: "updated_at",
    finished: { field: "status", values: ["sent", "delivered", "failed"] },
  },
  {
    key: "supportTickets",
    label: "Support tickets & complaints (resolved or closed)",
    group: "records",
    model: "Support",
    createdField: "created_at",
    updatedField: "updated_at",
    finished: { field: "status", values: ["resolved", "closed"] },
    children: [
      { key: "supportNotes", label: "Support notes", model: "SupportNote", parentField: "support_id" },
    ],
  },
  {
    key: "ivrCalls",
    label: "IVR calls",
    group: "records",
    model: "IVRCall",
    createdField: "created_at",
    updatedField: "updated_at",
  },
  {
    key: "carts",
    label: "Shopping carts",
    group: "records",
    model: "Cart",
    createdField: "created_at",
    updatedField: "updated_at",
  },
  {
    key: "notifications",
    label: "Admin notifications",
    group: "records",
    model: "Notification",
    createdField: "createdAt",
    updatedField: "updatedAt",
    children: [
      { key: "notificationReads", label: "Notification read marks", model: "NotificationRead", parentField: "notificationId" },
    ],
  },
  {
    key: "employeeRequests",
    label: "Employee requests (approved or rejected)",
    group: "records",
    model: "EmployeeRequest",
    createdField: "createdAt",
    updatedField: "updatedAt",
    finished: { field: "status", values: ["approved", "rejected"] },
  },
  {
    key: "activityLogs",
    label: "Activity logs",
    group: "logs",
    model: "ActivityLog",
    createdField: "created_at",
    updatedField: "updated_at",
  },
  {
    key: "loginLogs",
    label: "Admin login logs",
    group: "logs",
    model: "AdminLoginLogs",
    createdField: "createdAt",
    updatedField: "updatedAt",
  },
  {
    key: "integrationEvents",
    label: "Store integration events",
    group: "logs",
    model: "IntegrationEvent",
    createdField: "createdAt",
    updatedField: "updatedAt",
  },
  {
    key: "integrationJobs",
    label: "Store integration jobs (finished)",
    group: "logs",
    model: "IntegrationJob",
    createdField: "createdAt",
    updatedField: "updatedAt",
    finished: { field: "status", values: ["succeeded", "failed", "dead_letter"] },
  },
];

export function isRetentionMonths(value: unknown): value is RetentionMonths {
  return RETENTION_MONTH_OPTIONS.includes(value as RetentionMonths);
}

/**
 * Start of the kept period: the same day and time `months` calendar months
 * ago (clamped to the month's last day, so 31 May minus 3 months is 28/29 Feb).
 */
export function computeCutoff(months: number, now: Date = new Date()): Date {
  const cutoff = new Date(now);
  const day = cutoff.getUTCDate();
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  const lastDay = new Date(
    Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0),
  ).getUTCDate();
  cutoff.setUTCDate(Math.min(day, lastDay));
  return cutoff;
}

export interface RetentionFilterContext {
  cutoff: Date;
  /** Records changed at or after this are kept: they may not be in the backup */
  changedBefore: Date;
  /** Order status slugs whose behaviour is finished (from the registry) */
  finishedOrderStatuses: string[];
}

export function buildTargetFilter(
  target: RetentionTarget,
  ctx: RetentionFilterContext,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {
    [target.createdField]: { $lt: ctx.cutoff },
  };
  if (target.updatedField) {
    filter[target.updatedField] = { $lt: ctx.changedBefore };
  }
  if (target.finished) {
    const values =
      target.finished.values === "finishedOrderStatuses"
        ? ctx.finishedOrderStatuses
        : target.finished.values;
    // An empty list must match nothing, never everything
    filter[target.finished.field] = { $in: values };
  }
  return filter;
}

/** The phrase the masteradmin types to confirm, e.g. "DELETE OLDER THAN 6 MONTHS" */
export function confirmationPhrase(months: number): string {
  return `DELETE OLDER THAN ${months} MONTHS`;
}

/** A finished backup is accepted for deletion for this long */
export const BACKUP_VALID_MS = 60 * 60 * 1000;
