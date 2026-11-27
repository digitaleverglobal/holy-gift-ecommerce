import { PERMISSIONS, type PermissionCode } from "./constants";

/**
 * Permission needed to move an order INTO `status`. Shared by every status
 * picker (order details, COD change details, create order) and by the
 * update-order-status API, so the UI filter and the server check can't drift.
 *
 * Custom statuses without their own permission fall back to
 * UPDATE_STATUS_SINGLE.
 */
const STATUS_PERMISSION: Record<string, PermissionCode> = {
  pending: PERMISSIONS.ORDER.PENDING,
  processing: PERMISSIONS.ORDER.PROCESSING,
  confirmed: PERMISSIONS.ORDER.CONFIRMED,
  hold: PERMISSIONS.ORDER.HOLD,
  cancelled: PERMISSIONS.ORDER.CANCELED,
  canceled: PERMISSIONS.ORDER.CANCELED,
  not_responding: PERMISSIONS.ORDER.NOT_RESPONDING,
  in_courier: PERMISSIONS.ORDER.IN_COURIER,
  delivered: PERMISSIONS.ORDER.DELIVERED,
  completed: PERMISSIONS.ORDER.COMPLETED,
  failed: PERMISSIONS.ORDER.FAILED,
  returned: PERMISSIONS.ORDER.RETURNED,
  pending_return: PERMISSIONS.ORDER.PENDING_RETURN,
  cod_changed: PERMISSIONS.ORDER.COD_CHANGED,
  hand_delivery: PERMISSIONS.ORDER.HAND_DELIVERY,
  damaged: PERMISSIONS.ORDER.DAMAGE,
  hand_delivery_completed: PERMISSIONS.ORDER.HAND_DELIVERY_COMPLETED,
  other: PERMISSIONS.ORDER.OTHERS,
};

/**
 * Every permission needed to CREATE an order directly in `status` (create
 * order page + its API): the status's own permission, and for "completed"
 * also ORDER_COMPLETED_FROM_CREATE_PAGE.
 */
export function permissionsToCreateOrderWithStatus(
  status: string,
): PermissionCode[] {
  const codes = [permissionForStatusChange(status)];
  if (status.toLowerCase() === "completed") {
    codes.push(PERMISSIONS.ORDER.COMPLETED_FROM_CREATE_PAGE);
  }
  return codes;
}

export function permissionForStatusChange(status: string): PermissionCode {
  return (
    STATUS_PERMISSION[status.toLowerCase()] ??
    PERMISSIONS.ORDER.SINGLE_UPDATE_STATUS
  );
}
