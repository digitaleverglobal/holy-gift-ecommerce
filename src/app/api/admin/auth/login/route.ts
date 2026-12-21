import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { AdminLoginLogModel } from "@/features/admin/admins/schema/loginInfo.schema";
import { connectToDatabase } from "@/database/db";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";
import {
  getClientInfo,
  getRequestDeviceType,
  isMobileDevice,
} from "@/utils/getClientIp";
import { SystemSettingsModel } from "@/features/admin/ip-mobile-blocked/schema/systemSettings.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import type { RoleMobileLoginSetting } from "@/features/admin/ip-mobile-blocked/types/systemSettingsTypes";

const loginSchema = z.object({
  email: z.email("Invalid email"),
  password: z.string().min(8, "Password is required"),
});

export async function POST(request: NextRequest) {
  let email: string | undefined;
  try {
    const validatedData = await validateRequestBody(request, loginSchema);
    email = validatedData.email;
    const password = validatedData.password;

    console.log(
      "[Login Attempt] Email:",
      email,
      "Timestamp:",
      new Date().toISOString(),
    );

    await connectToDatabase();

    // Device gate: phones and tablets can be blocked from the admin login in
    // Settings > Device. Desktop/laptop is always allowed. Checked before the
    // credentials are looked at, and it applies to every admin, superadmins
    // included. If the setting cannot be read, fall back to blocking both.
    const deviceType = getRequestDeviceType(request);
    if (deviceType !== "desktop") {
      let blocked = { mobile: true, tablet: true };
      try {
        const deviceSettings = await SystemSettingsModel.getCurrentSettings();
        if (deviceSettings.blocked_devices) {
          blocked = {
            mobile: deviceSettings.blocked_devices.mobile !== false,
            tablet: deviceSettings.blocked_devices.tablet !== false,
          };
        }
      } catch (deviceSettingsError) {
        console.error(
          "[Device Gate] Failed to read device settings, blocking by default:",
          deviceSettingsError,
        );
      }
      if (blocked[deviceType]) {
        throw new AuthorizationError(
          deviceType === "tablet"
            ? "Login from tablets is not allowed. Please use a desktop or laptop computer."
            : "Login from mobile phones is not allowed. Please use a desktop or laptop computer.",
        );
      }
    }

    // Extract IP and User Agent using utility function
    const { ip, userAgent } = getClientInfo(request);

    // Check if the device is mobile (always false past the gate above)
    const isMobile = isMobileDevice(request);

    // Get system settings to check mobile login status
    let systemSettings;
    try {
      systemSettings = await SystemSettingsModel.getCurrentSettings();
    } catch (settingsError) {
      console.error(
        "[Login Error] Failed to get system settings:",
        settingsError,
      );
      throw new AuthorizationError(
        "System configuration error. Please contact administrator.",
      );
    }

    // Find the admin first to get their role for role-based mobile login check
    // DO NOT populate admin_role to avoid large payload (127 permissions)
    let admin;
    try {
      admin = await AdminModel.findOne({ email }).select("+password").populate({
        path: "admin_role",
        select: "_id role_name", // Only get ID and name, not all permissions
      });
    } catch (populateError) {
      console.error(
        "[Login Error] Failed to populate admin role:",
        populateError,
      );
      // Try without populate if it fails
      admin = await AdminModel.findOne({ email }).select("+password");
    }

    if (!admin) {
      throw new AuthorizationError("Invalid email or password");
    }

    const isPasswordValid = await admin.comparePassword(password);

    if (!isPasswordValid) {
      throw new AuthorizationError("Invalid email or password");
    }

    // Check if admin account is active
    if (!admin.isActive) {
      throw new AuthorizationError(
        "You are not authorized for login. Please contact administration.",
      );
    }

    // Determine if this specific admin can login from mobile
    let canLoginFromMobile = systemSettings.mobile_login_enabled;
    let mobileLoginRoleName: string | null = null;
    const useRoleBased = systemSettings.use_role_based_mobile_login === true;

    // Super admins and the masteradmin (above superadmin) bypass the mobile
    // login restriction. The office IP whitelist below still applies to them.
    const isSuperAdmin =
      admin.role === "superadmin" || admin.role === "masteradmin";

    // Get admin's role ID (from populated admin_role or the ObjectId)
    let adminRoleId: string | undefined = undefined;
    try {
      if ((admin as any).admin_role) {
        if ((admin as any).admin_role._id) {
          adminRoleId = (admin as any).admin_role._id.toString();
        } else if (typeof (admin as any).admin_role === "string") {
          adminRoleId = (admin as any).admin_role;
        }
      }
    } catch (roleError) {
      console.error(
        "[Login Error] Failed to extract admin role ID:",
        roleError,
      );
    }
    const legacyRole = admin.role; // "admin" or "superadmin"

    // Log for debugging
    console.log("[Mobile Login Check]", {
      isMobile,
      mobile_login_enabled: systemSettings.mobile_login_enabled,
      use_role_based_mobile_login: useRoleBased,
    });

    // Skip mobile login check for super admins - they can always login from any device
    if (
      !isSuperAdmin &&
      isMobile &&
      systemSettings.mobile_login_enabled &&
      useRoleBased
    ) {
      console.log("[Mobile Login] Checking role permissions");

      // First try to find by role_id (custom roles) - this takes priority
      let roleSetting: RoleMobileLoginSetting | undefined = undefined;

      try {
        if (adminRoleId) {
          roleSetting = systemSettings.role_mobile_login_settings?.find(
            (r: RoleMobileLoginSetting) => {
              try {
                const settingRoleId = r.role_id?.toString();
                return settingRoleId === adminRoleId;
              } catch (e) {
                console.error("[Mobile Login] Error comparing role IDs:", e);
                return false;
              }
            },
          );
        }

        // If not found by role_id, check by legacy role field
        if (!roleSetting && legacyRole && legacyRole !== "superadmin") {
          roleSetting = systemSettings.role_mobile_login_settings?.find(
            (r: RoleMobileLoginSetting) => r.role === legacyRole,
          );
        }

        console.log("[Mobile Login] Found role setting:", roleSetting);

        // If role-based mode is enabled and no setting exists for this role, DENY access
        // This ensures only explicitly allowed roles can login from mobile
        if (roleSetting) {
          canLoginFromMobile = roleSetting.enabled;

          // Get the role name for error message if disabled
          if (!canLoginFromMobile) {
            if (roleSetting.roleInfo) {
              mobileLoginRoleName = roleSetting.roleInfo.role_name;
            } else if (roleSetting.role_id) {
              // Fetch role name if we have role_id but no roleInfo
              try {
                const roleDoc = await RoleModel.findById(roleSetting.role_id)
                  .select("role_name")
                  .lean();
                if (roleDoc) {
                  mobileLoginRoleName = (roleDoc as any).role_name;
                }
              } catch (e) {
                console.error("[Mobile Login] Error fetching role name:", e);
              }
            } else if (roleSetting.role) {
              mobileLoginRoleName =
                roleSetting.role === "superadmin" ? "Super Admin" : "Admin";
            }
          }
        } else {
          // No setting found for this role in role-based mode - deny by default
          canLoginFromMobile = false;

          // Try to get role name for the error message
          if (adminRoleId) {
            try {
              const roleDoc = await RoleModel.findById(adminRoleId)
                .select("role_name")
                .lean();
              if (roleDoc) {
                mobileLoginRoleName = (roleDoc as any).role_name;
              }
            } catch (e) {
              console.error(
                "[Mobile Login] Error fetching role name for error:",
                e,
              );
            }
          }
          if (!mobileLoginRoleName && legacyRole) {
            mobileLoginRoleName =
              legacyRole === "superadmin" ? "Super Admin" : "Admin";
          }
        }

        console.log("[Mobile Login] Final decision:", {
          canLoginFromMobile,
          mobileLoginRoleName,
        });
      } catch (roleCheckError) {
        console.error(
          "[Mobile Login] Error in role check logic:",
          roleCheckError,
        );
        // If role check fails, fall back to basic mobile login setting
        canLoginFromMobile = systemSettings.mobile_login_enabled;
      }
    }

    // Block mobile login if not allowed for this role (super admins bypass this)
    if (isMobile && !canLoginFromMobile && !isSuperAdmin) {
      const errorMessage = useRoleBased
        ? `Mobile login is not enabled for your role ${mobileLoginRoleName || ""}. Please login from a whitelisted office IP address.`
        : "Mobile login is currently disabled. Please login from a whitelisted office IP address.";
      console.log("[Mobile Login] Blocking login:", errorMessage);
      throw new AuthorizationError(errorMessage);
    }

    // If mobile login is disabled for this user, enforce office IP whitelist
    // If mobile login is enabled, only enforce office IP whitelist if there are active IPs
    const activeOfficeIps = await OfficeIpModel.find({
      is_active: true,
    }).lean();

    // Enforce IP whitelist if:
    // 1. This user cannot login from mobile, OR
    // 2. Mobile login is enabled but there are active office IPs configured
    const shouldEnforceIpWhitelist =
      !canLoginFromMobile || activeOfficeIps.length > 0;

    if (shouldEnforceIpWhitelist && activeOfficeIps.length > 0) {
      // Check if current IP is in the whitelist
      const isIpWhitelisted = activeOfficeIps.some(
        (entry) => entry.ip_address === ip,
      );

      if (!isIpWhitelisted) {
        throw new AuthorizationError(
          "Access denied from this IP address. Please contact the administrator.",
        );
      }
    }

    // Update last login timestamp using updateOne to avoid re-hashing password
    await AdminModel.updateOne(
      { _id: admin._id },
      { $set: { lastLogin: new Date() } },
    );

    // Create admin login log entry (don't await to not block response)
    AdminLoginLogModel.create({
      adminId: admin._id,
      email: admin.email,
      ip,
      userAgent,
    }).catch((err) => console.error("Failed to create login log:", err));

    // Log user login activity with device and location info (don't await to not block response)
    logUserActivity(request, {
      userId: admin._id.toString(),
      role: admin.role,
      actionType: "login",
      entityType: "User",
      entityId: admin._id.toString(),
      description: `Admin ${admin.email} logged in successfully`,
      ipAddress: ip,
      userAgent: userAgent,
      metadata: {
        email: admin.email,
        name: admin.name,
        loginTime: new Date().toISOString(),
        tokenGenerated: true,
        expiresIn: "7d",
        isMobile: isMobile,
        mobileLoginEnabled: systemSettings.mobile_login_enabled,
      },
    }).catch((err) => console.error("Failed to log user activity:", err));

    // Create minimal user object to reduce payload size and avoid Cloudflare 502 errors
    // Permissions should be fetched separately via dedicated endpoints
    const userResponse = {
      _id: admin._id,
      email: admin.email,
      name: admin.name,
      phone: admin.phone,
      address: admin.address,
      image: admin.image,
      role: admin.role,
      admin_role: admin.admin_role
        ? {
            _id: (admin as any).admin_role._id,
            role_name: (admin as any).admin_role.role_name,
          }
        : undefined,
      isActive: admin.isActive,
      lastLogin: admin.lastLogin,
    };

    const response = NextResponse.json(
      {
        success: true,
        data: {
          user: userResponse,
        },
        timestamp: new Date().toISOString(),
      },
      { status: StatusCodes.OK },
    );

    return response;
  } catch (error) {
    console.error(
      "[Login Error] Unhandled error for email:",
      email,
      "Error:",
      error,
    );
    return handleApiError(error);
  }
}
