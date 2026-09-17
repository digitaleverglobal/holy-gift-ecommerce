import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN PERMISSION CHECKS
// ═══════════════════════════════════════════════════════════════
// Follows the same shape as the complaint system's checkers so admin
// route guards stay consistent across features.

async function hasPermission(permissionCode: string): Promise<boolean> {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) return false;

    // Superadmin and masteradmin bypass all permission checks.
    if (
      session.user.role === "superadmin" ||
      session.user.role === "masteradmin"
    ) {
      return true;
    }

    const result = await checkUserPermission(session.user._id, permissionCode);
    return result.hasPermission;
  } catch (error) {
    console.error("Spin & Win permission check error:", error);
    return false;
  }
}

/** Viewing implies any of view / manage / view-rewards. */
export async function canViewSpinAndWin(): Promise<boolean> {
  const [view, manage, rewards] = await Promise.all([
    hasPermission(PERMISSIONS.SPIN_AND_WIN.VIEW),
    hasPermission(PERMISSIONS.SPIN_AND_WIN.MANAGE),
    hasPermission(PERMISSIONS.SPIN_AND_WIN.VIEW_REWARDS),
  ]);
  return view || manage || rewards;
}

export async function canManageSpinAndWin(): Promise<boolean> {
  return hasPermission(PERMISSIONS.SPIN_AND_WIN.MANAGE);
}

export async function canViewSpinRewards(): Promise<boolean> {
  const [rewards, manage] = await Promise.all([
    hasPermission(PERMISSIONS.SPIN_AND_WIN.VIEW_REWARDS),
    hasPermission(PERMISSIONS.SPIN_AND_WIN.MANAGE),
  ]);
  return rewards || manage;
}

export async function requireViewSpinAndWin(): Promise<void> {
  if (!(await canViewSpinAndWin())) {
    throw new AuthorizationError(
      "You do not have permission to view Spin & Win",
    );
  }
}

export async function requireManageSpinAndWin(): Promise<void> {
  if (!(await canManageSpinAndWin())) {
    throw new AuthorizationError(
      "You do not have permission to manage Spin & Win",
    );
  }
}

export async function requireViewSpinRewards(): Promise<void> {
  if (!(await canViewSpinRewards())) {
    throw new AuthorizationError(
      "You do not have permission to view Spin & Win rewards",
    );
  }
}
