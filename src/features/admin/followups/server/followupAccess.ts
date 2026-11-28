import mongoose from "mongoose";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { hasPermission } from "@/lib/permissions/server";

export type FollowUpAccess =
  | { allowed: false; error: string }
  /** `onlyAssignee` null = may see everyone's follow-ups */
  | { allowed: true; onlyAssignee: mongoose.Types.ObjectId | null };

/**
 * Who may read follow-ups, and whose. Shared by the list and the export so
 * both apply the same rule:
 * - must be staff with FOLLOW_UPS (superadmin/masteradmin always pass)
 * - sees everyone's with CUSTOMER_EVERYONE_FOLLOWUPS, otherwise only the
 *   follow-ups assigned to them
 */
export async function followUpAccess(): Promise<FollowUpAccess> {
  const session = await getServerAuthSession();
  const user = session?.user as { _id?: string; role?: string } | undefined;
  if (!user?._id || user.role === "customer") {
    return { allowed: false, error: "Unauthorized: Please log in to continue" };
  }
  if (user.role === "superadmin" || user.role === "masteradmin") {
    return { allowed: true, onlyAssignee: null };
  }
  if (!(await hasPermission(PERMISSIONS.FOLLOW_UPS.FOLLOW_UPS))) {
    return { allowed: false, error: "You don't have permission to see follow-ups" };
  }
  const seesEveryone = await hasPermission(PERMISSIONS.CUSTOMER.EVERYONE_FOLLOWUPS);
  return {
    allowed: true,
    onlyAssignee: seesEveryone ? null : new mongoose.Types.ObjectId(user._id),
  };
}

/**
 * The assigned_to condition: the employee filter only narrows within what
 * the user may see — it can never widen a restricted user's view.
 */
export function assigneeCondition(
  access: { onlyAssignee: mongoose.Types.ObjectId | null },
  employeeFilter?: string,
): mongoose.Types.ObjectId | undefined {
  if (access.onlyAssignee) return access.onlyAssignee;
  if (employeeFilter && employeeFilter !== "all" && mongoose.isValidObjectId(employeeFilter)) {
    return new mongoose.Types.ObjectId(employeeFilter);
  }
  return undefined;
}
