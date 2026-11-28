import { PERMISSIONS, type PermissionCode } from "./constants";

/**
 * Which orders a non-superadmin may SEE, by status. Applies on top of the
 * assignment scope (ORDER_EVERYONE_ALL): an employee only sees an order when
 * it is in their scope AND its status is one they may view — assigned orders
 * in a hidden status stay hidden too.
 *
 * Built-in statuses each have their own code; every status created under
 * Settings › Order Statuses shares ORDER_VIEW_STATUS_CUSTOM.
 *
 * Pure (no server imports): used by the order filter pipeline, the summary
 * modals, next/previous navigation and the status tabs.
 */

export const VIEW_STATUS_PERMISSION: Readonly<Record<string, PermissionCode>> = {
  pending: PERMISSIONS.ORDER_VIEW_STATUS.PENDING,
  not_responding: PERMISSIONS.ORDER_VIEW_STATUS.NOT_RESPONDING,
  confirmed: PERMISSIONS.ORDER_VIEW_STATUS.CONFIRMED,
  processing: PERMISSIONS.ORDER_VIEW_STATUS.PROCESSING,
  in_courier: PERMISSIONS.ORDER_VIEW_STATUS.IN_COURIER,
  delivered: PERMISSIONS.ORDER_VIEW_STATUS.DELIVERED,
  completed: PERMISSIONS.ORDER_VIEW_STATUS.COMPLETED,
  cancelled: PERMISSIONS.ORDER_VIEW_STATUS.CANCELLED,
  returned: PERMISSIONS.ORDER_VIEW_STATUS.RETURNED,
  partially_returned: PERMISSIONS.ORDER_VIEW_STATUS.PARTIALLY_RETURNED,
  pending_return: PERMISSIONS.ORDER_VIEW_STATUS.PENDING_RETURN,
  hold: PERMISSIONS.ORDER_VIEW_STATUS.HOLD,
  damaged: PERMISSIONS.ORDER_VIEW_STATUS.DAMAGED,
  hand_delivery: PERMISSIONS.ORDER_VIEW_STATUS.HAND_DELIVERY,
  hand_delivery_completed: PERMISSIONS.ORDER_VIEW_STATUS.HAND_DELIVERY_COMPLETED,
  other: PERMISSIONS.ORDER_VIEW_STATUS.OTHER,
  in_complete: PERMISSIONS.ORDER_VIEW_STATUS.IN_COMPLETE,
  failed: PERMISSIONS.ORDER_VIEW_STATUS.FAILED,
  cod_changed: PERMISSIONS.ORDER_VIEW_STATUS.COD_CHANGED,
};

const BUILT_IN_SLUGS = Object.keys(VIEW_STATUS_PERMISSION);

/** Permission needed to see orders in `status` (custom statuses share one). */
export function viewPermissionForStatus(status: string): PermissionCode {
  // "Hold Follow Up" is a view of hold orders, not a status of its own
  const slug = status === "hold_follow_up" ? "hold" : status;
  return VIEW_STATUS_PERMISSION[slug] ?? PERMISSIONS.ORDER_VIEW_STATUS.CUSTOM;
}

export function canViewOrderStatus(
  status: string,
  has: (code: string) => boolean,
): boolean {
  return has(viewPermissionForStatus(status));
}

/**
 * The `order_status` condition limiting a query to the statuses the holder
 * of `codes` may see, or null when they may see every status.
 *
 * - all built-ins + custom   → null (no restriction)
 * - custom allowed           → { $nin: hidden built-ins }
 * - custom not allowed       → { $in: allowed built-ins } (may be empty)
 */
export function orderStatusVisibilityCondition(
  codes: Iterable<string>,
): { $in: string[] } | { $nin: string[] } | null {
  const held = new Set(codes);
  const hidden = BUILT_IN_SLUGS.filter(
    (slug) => !held.has(VIEW_STATUS_PERMISSION[slug]),
  );
  if (held.has(PERMISSIONS.ORDER_VIEW_STATUS.CUSTOM)) {
    return hidden.length === 0 ? null : { $nin: hidden };
  }
  return { $in: BUILT_IN_SLUGS.filter((slug) => !hidden.includes(slug)) };
}

/**
 * Narrow an existing `order_status` match value (a slug, `{ $in }`, or
 * nothing) by the visibility condition. Never widens what was asked for.
 */
export function applyStatusVisibility(
  current: unknown,
  condition: ReturnType<typeof orderStatusVisibilityCondition>,
): unknown {
  if (!condition) return current;
  const allowed = (slug: string) =>
    "$in" in condition
      ? condition.$in.includes(slug)
      : !condition.$nin.includes(slug);

  if (current === undefined) return condition;
  if (typeof current === "string") {
    return allowed(current) ? current : { $in: [] };
  }
  const requested = (current as { $in?: unknown })?.$in;
  if (Array.isArray(requested)) {
    return { $in: requested.filter((s) => allowed(String(s))) };
  }
  // Other operators (e.g. $nin): keep them and add the visibility operator
  const other = current as Record<string, unknown>;
  if ("$in" in condition) return { ...other, $in: condition.$in };
  const excluded = Array.isArray(other.$nin) ? (other.$nin as string[]) : [];
  return { ...other, $nin: [...new Set([...excluded, ...condition.$nin])] };
}
