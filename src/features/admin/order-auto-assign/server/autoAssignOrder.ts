import { Types } from "mongoose";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { OrderAutoAssignModel } from "../schema/orderAutoAssignSchema";

/**
 * Order statuses that mean an order is still being worked on by its
 * assignee. Used for the "current workload" count on the auto-assign page.
 */
export const IN_PROGRESS_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
];

/**
 * Pick the next employee in the round-robin rotation and advance the cursor.
 * Only enabled employees whose admin account is still active take part.
 * Returns null when nobody is enabled for auto-assign.
 */
export async function pickNextAutoAssignee(): Promise<Types.ObjectId | null> {
  const activeAdminIds = await AdminModel.distinct("_id", {
    isActive: true,
    role: { $ne: "masteradmin" },
  });
  if (activeAdminIds.length === 0) return null;

  // Atomic find-and-advance: the least recently assigned employee is chosen
  // and moved to the back of the rotation in a single write.
  const slot = await OrderAutoAssignModel.findOneAndUpdate(
    { enabled: true, admin: { $in: activeAdminIds } },
    {
      $set: { last_assigned_at: new Date() },
      $inc: { total_auto_assigned: 1 },
    },
    { sort: { last_assigned_at: 1, _id: 1 }, new: true },
  ).lean();

  return slot?.admin ?? null;
}

/**
 * Assign a freshly placed order to the next auto-assign employee. Orders
 * that already have an assignee are left untouched.
 */
export async function autoAssignNewOrder(
  orderId: Types.ObjectId | string,
): Promise<Types.ObjectId | null> {
  const assignee = await pickNextAutoAssignee();
  if (!assignee) return null;

  const result = await OrderModel.updateOne(
    {
      _id: orderId,
      $or: [{ assigned_to: null }, { assigned_to: { $exists: false } }],
    },
    { $set: { assigned_to: assignee, assigned_at: new Date() } },
  );

  return result.modifiedCount > 0 ? assignee : null;
}
