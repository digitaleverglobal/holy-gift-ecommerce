import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

// ═══════════════════════════════════════════════════════════════
// 🆕 COMPLAINT SYSTEM PERMISSION CHECKERS
// ═══════════════════════════════════════════════════════════════

/**
 * Helper function to check if current user has a specific permission
 */
async function hasPermission(permissionCode: string): Promise<boolean> {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      return false;
    }

    // Superadmin and masteradmin bypass all permission checks
    if (
      session.user.role === "superadmin" ||
      session.user.role === "masteradmin"
    ) {
      return true;
    }

    const result = await checkUserPermission(session.user._id, permissionCode);
    return result.hasPermission;
  } catch (error) {
    console.error("Permission check error:", error);
    return false;
  }
}

/**
 * Check if user can view complaints
 */
export async function canViewComplaints(): Promise<boolean> {
  const viewAll = await hasPermission(PERMISSIONS.COMPLAINT.VIEW_ALL as any);
  const viewOwn = await hasPermission(PERMISSIONS.COMPLAINT.VIEW_OWN as any);
  const view = await hasPermission(PERMISSIONS.COMPLAINT.VIEW as any);
  return (viewAll || viewOwn || view) as boolean;
}

export async function canViewAllComplaints(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT.VIEW_ALL as any,
  )) as boolean;
}

/**
 * Check if user can create complaints
 */
export async function canCreateComplaint(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.COMPLAINT.CREATE as any)) as boolean;
}

/**
 * Check if user can edit complaints
 */
export async function canEditComplaint(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.COMPLAINT.EDIT as any)) as boolean;
}

/**
 * Check if user can delete complaints
 */
export async function canDeleteComplaint(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.COMPLAINT.DELETE as any)) as boolean;
}

/**
 * Check if user can bulk delete complaints
 */
export async function canBulkDeleteComplaints(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT.BULK_DELETE as any,
  )) as boolean;
}

/**
 * Check if user can resolve complaints
 */
export async function canResolveComplaint(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.COMPLAINT.RESOLVE as any)) as boolean;
}

/**
 * Check if user can close complaints
 */
export async function canCloseComplaint(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.COMPLAINT.CLOSE as any)) as boolean;
}

/**
 * Check if user can assign complaints
 */
export async function canAssignComplaint(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.COMPLAINT.ASSIGN as any)) as boolean;
}

/**
 * Check if user can reassign complaints
 */
export async function canReassignComplaint(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT.REASSIGN as any,
  )) as boolean;
}

/**
 * Check if user can escalate complaints
 */
export async function canEscalateComplaint(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT.ESCALATE as any,
  )) as boolean;
}

/**
 * Check if user can communicate on complaints
 */
export async function canCommunicateComplaint(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT.COMMUNICATE as any,
  )) as boolean;
}

/**
 * Check if user can view customer history
 */
export async function canViewCustomerHistory(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT.VIEW_CUSTOMER_HISTORY as any,
  )) as boolean;
}

/**
 * Check if user can manage teams
 */
export async function canManageTeams(): Promise<boolean> {
  const view = await hasPermission(PERMISSIONS.COMPLAINT_TEAM.VIEW as any);
  const create = await hasPermission(PERMISSIONS.COMPLAINT_TEAM.CREATE as any);
  const edit = await hasPermission(PERMISSIONS.COMPLAINT_TEAM.EDIT as any);
  return (view || create || edit) as boolean;
}

/**
 * Check if user can create teams
 */
export async function canCreateTeam(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT_TEAM.CREATE as any,
  )) as boolean;
}

/**
 * Check if user can edit teams
 */
export async function canEditTeam(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT_TEAM.EDIT as any,
  )) as boolean;
}

/**
 * Check if user can delete teams
 */
export async function canDeleteTeam(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT_TEAM.DELETE as any,
  )) as boolean;
}

/**
 * Check if user can manage SLA configurations
 */
export async function canManageSLAConfig(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.COMPLAINT_SLA.MANAGE_CONFIG as any,
  )) as boolean;
}

/**
 * Check if user can view complaint dashboard
 */
export async function canViewComplaintDashboard(): Promise<boolean> {
  const dashboardView = await hasPermission(
    PERMISSIONS.COMPLAINT_DASHBOARD.VIEW as any,
  );
  const complaintReports = await hasPermission(
    PERMISSIONS.COMPLAINT.VIEW_REPORTS as any,
  );
  return (dashboardView || complaintReports) as boolean;
}

/**
 * Check if user can create FCR
 */
export async function canCreateFCR(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.FCR.CREATE as any)) as boolean;
}

/**
 * Check if user can manage FCR
 */
export async function canManageFCR(): Promise<boolean> {
  const view = await hasPermission(PERMISSIONS.FCR.VIEW as any);
  const create = await hasPermission(PERMISSIONS.FCR.CREATE as any);
  return (view || create) as boolean;
}

/**
 * Check if user can quick resolve FCR
 */
export async function canQuickResolveFCR(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.FCR.QUICK_RESOLVE as any)) as boolean;
}

/**
 * Check if user can convert FCR to complaint
 */
export async function canConvertFCRToComplaint(): Promise<boolean> {
  return (await hasPermission(
    PERMISSIONS.FCR.CONVERT_TO_COMPLAINT as any,
  )) as boolean;
}

/**
 * Check if user can delete FCR
 */
export async function canDeleteFCR(): Promise<boolean> {
  return (await hasPermission(PERMISSIONS.FCR.DELETE as any)) as boolean;
}

/**
 * Require delete FCR permission or throw error
 */
export async function requireDeleteFCR(): Promise<void> {
  if (!(await canDeleteFCR())) {
    throw new AuthorizationError(
      "You don't have permission to delete FCR tickets",
    );
  }
}

/**
 * Require permission or throw error
 */
export async function requirePermission(permission: string): Promise<void> {
  const hasPerm = await hasPermission(permission as any);
  if (
    !hasPerm ||
    (typeof hasPerm === "object" && Object.values(hasPerm).every((v) => !v))
  ) {
    throw new AuthorizationError(
      "You don't have permission to perform this action",
    );
  }
}

/**
 * Require view complaints permission or throw error
 */
export async function requireViewComplaints(): Promise<void> {
  if (!(await canViewComplaints())) {
    throw new AuthorizationError(
      "You don't have permission to view complaints",
    );
  }
}

/**
 * Require create complaint permission or throw error
 */
export async function requireCreateComplaint(): Promise<void> {
  if (!(await canCreateComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to create complaints",
    );
  }
}

/**
 * Require edit complaint permission or throw error
 */
export async function requireEditComplaint(): Promise<void> {
  if (!(await canEditComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to edit complaints",
    );
  }
}

/**
 * Require delete complaint permission or throw error
 */
export async function requireDeleteComplaint(): Promise<void> {
  if (!(await canDeleteComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to delete complaints",
    );
  }
}

/**
 * Require resolve complaint permission or throw error
 */
export async function requireResolveComplaint(): Promise<void> {
  if (!(await canResolveComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to resolve complaints",
    );
  }
}

/**
 * Require close complaint permission or throw error
 */
export async function requireCloseComplaint(): Promise<void> {
  if (!(await canCloseComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to close complaints",
    );
  }
}

/**
 * Require assign complaint permission or throw error
 */
export async function requireAssignComplaint(): Promise<void> {
  if (!(await canAssignComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to assign complaints",
    );
  }
}

/**
 * Require escalate complaint permission or throw error
 */
export async function requireEscalateComplaint(): Promise<void> {
  if (!(await canEscalateComplaint())) {
    throw new AuthorizationError(
      "You don't have permission to escalate complaints",
    );
  }
}

/**
 * Require manage teams permission or throw error
 */
export async function requireManageTeams(): Promise<void> {
  if (!(await canManageTeams())) {
    throw new AuthorizationError(
      "You don't have permission to manage complaint teams",
    );
  }
}

/**
 * Require create team permission or throw error
 */
export async function requireCreateTeam(): Promise<void> {
  if (!(await canCreateTeam())) {
    throw new AuthorizationError("You don't have permission to create teams");
  }
}

/**
 * Require edit team permission or throw error
 */
export async function requireEditTeam(): Promise<void> {
  if (!(await canEditTeam())) {
    throw new AuthorizationError("You don't have permission to edit teams");
  }
}

/**
 * Require delete team permission or throw error
 */
export async function requireDeleteTeam(): Promise<void> {
  if (!(await canDeleteTeam())) {
    throw new AuthorizationError("You don't have permission to delete teams");
  }
}

/**
 * Require manage SLA config permission or throw error
 */
export async function requireManageSLAConfig(): Promise<void> {
  if (!(await canManageSLAConfig())) {
    throw new AuthorizationError(
      "You don't have permission to manage SLA configurations",
    );
  }
}

/**
 * Require view dashboard permission or throw error
 */
export async function requireViewDashboard(): Promise<void> {
  if (!(await canViewComplaintDashboard())) {
    throw new AuthorizationError(
      "You don't have permission to view complaint dashboard",
    );
  }
}
