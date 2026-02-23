/**
 * Shared admin login service.
 *
 * Contains the core login-validation logic so that both the
 * NextAuth `authorize` callback and the `/api/admin/auth/login`
 * REST route can call it **directly** without an extra HTTP
 * round-trip (which causes 502 / 504 in production).
 */

import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { AdminLoginLogModel } from "@/features/admin/admins/schema/loginInfo.schema";
import { connectToDatabase } from "@/database/db";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";
import { SystemSettingsModel } from "@/features/admin/ip-mobile-blocked/schema/systemSettings.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import type { RoleMobileLoginSetting } from "@/features/admin/ip-mobile-blocked/types/systemSettingsTypes";

// ─── types ───────────────────────────────────────────────────────────────────

export interface AdminLoginParams {
  email: string;
  password: string;
  ip: string;
  userAgent: string;
  isMobile: boolean;
}

export interface AdminLoginResult {
  success: true;
  user: any; // The admin document (toJSON)
}

// ─── main service function ───────────────────────────────────────────────────

export async function validateAdminLogin(
  params: AdminLoginParams,
): Promise<AdminLoginResult> {
  const { email, password, ip, userAgent, isMobile } = params;

  await connectToDatabase();

  // ── system settings ────────────────────────────────────────────────────────
  const systemSettings = await SystemSettingsModel.getCurrentSettings();

  // ── find admin ─────────────────────────────────────────────────────────────
  const admin = await AdminModel.findOne({ email })
    .select("+password")
    .populate("admin_role");

  if (!admin) {
    throw new LoginError("Invalid email or password");
  }

  const isPasswordValid = await admin.comparePassword(password);
  if (!isPasswordValid) {
    throw new LoginError("Invalid email or password");
  }

  if (!admin.isActive) {
    throw new LoginError(
      "You are not authorized for login. Please contact administration.",
    );
  }

  // ── mobile-login & role checks ────────────────────────────────────────────
  let canLoginFromMobile = systemSettings.mobile_login_enabled;
  let mobileLoginRoleName: string | null = null;
  const useRoleBased = systemSettings.use_role_based_mobile_login === true;
  const isSuperAdmin = admin.role === "superadmin";

  let adminRoleId: string | undefined;
  if ((admin as any).admin_role) {
    adminRoleId =
      (admin as any).admin_role._id?.toString() ??
      (typeof (admin as any).admin_role === "string"
        ? (admin as any).admin_role
        : undefined);
  }
  const legacyRole = admin.role;

  if (
    !isSuperAdmin &&
    isMobile &&
    systemSettings.mobile_login_enabled &&
    useRoleBased
  ) {
    let roleSetting: RoleMobileLoginSetting | undefined;

    if (adminRoleId) {
      roleSetting = systemSettings.role_mobile_login_settings?.find(
        (r: RoleMobileLoginSetting) => r.role_id?.toString() === adminRoleId,
      );
    }

    if (!roleSetting && legacyRole && legacyRole !== "superadmin") {
      roleSetting = systemSettings.role_mobile_login_settings?.find(
        (r: RoleMobileLoginSetting) => r.role === legacyRole,
      );
    }

    if (roleSetting) {
      canLoginFromMobile = roleSetting.enabled;
      if (!canLoginFromMobile) {
        mobileLoginRoleName = await resolveRoleName(roleSetting, adminRoleId);
      }
    } else {
      canLoginFromMobile = false;
      mobileLoginRoleName = await resolveRoleNameFallback(
        adminRoleId,
        legacyRole,
      );
    }
  }

  if (isMobile && !canLoginFromMobile && !isSuperAdmin) {
    const msg = useRoleBased
      ? `Mobile login is not enabled for your role ${mobileLoginRoleName || ""}. Please login from a whitelisted office IP address.`
      : "Mobile login is currently disabled. Please login from a whitelisted office IP address.";
    throw new LoginError(msg);
  }

  // ── IP whitelist ──────────────────────────────────────────────────────────
  const activeOfficeIps = await OfficeIpModel.find({ is_active: true }).lean();
  const shouldEnforceIpWhitelist =
    !canLoginFromMobile || activeOfficeIps.length > 0;

  if (shouldEnforceIpWhitelist && activeOfficeIps.length > 0) {
    const isIpWhitelisted = activeOfficeIps.some(
      (entry) => entry.ip_address === ip,
    );
    if (!isIpWhitelisted) {
      throw new LoginError(
        "Access denied from this IP address. Please contact the administrator.",
      );
    }
  }

  // ── update last login (non-blocking) ──────────────────────────────────────
  AdminModel.updateOne(
    { _id: admin._id },
    { $set: { lastLogin: new Date() } },
  ).catch((err) => console.error("Failed to update lastLogin:", err));

  // ── create login log (non-blocking) ───────────────────────────────────────
  AdminLoginLogModel.create({
    adminId: admin._id,
    email: admin.email,
    ip,
    userAgent,
  }).catch((err) => console.error("Failed to create login log:", err));

  return {
    success: true,
    user: admin.toJSON(),
  };
}

// ─── helpers ─────────────────────────────────────────────────────────────────

export class LoginError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoginError";
  }
}

async function resolveRoleName(
  roleSetting: RoleMobileLoginSetting,
  adminRoleId?: string,
): Promise<string | null> {
  if (roleSetting.roleInfo) return roleSetting.roleInfo.role_name;
  if (roleSetting.role_id) {
    try {
      const doc = await RoleModel.findById(roleSetting.role_id)
        .select("role_name")
        .lean();
      if (doc) return (doc as any).role_name;
    } catch {
      /* ignore */
    }
  }
  if (roleSetting.role) {
    return roleSetting.role === "superadmin" ? "Super Admin" : "Admin";
  }
  return null;
}

async function resolveRoleNameFallback(
  adminRoleId?: string,
  legacyRole?: string,
): Promise<string | null> {
  if (adminRoleId) {
    try {
      const doc = await RoleModel.findById(adminRoleId)
        .select("role_name")
        .lean();
      if (doc) return (doc as any).role_name;
    } catch {
      /* ignore */
    }
  }
  if (legacyRole) {
    return legacyRole === "superadmin" ? "Super Admin" : "Admin";
  }
  return null;
}
