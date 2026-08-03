import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError, createSuccessResponse } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { connectToDatabase } from "@/database/db";
import { SystemSettingsModel } from "@/features/admin/ip-mobile-blocked/schema/systemSettings.schema";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import type { IAdmin } from "@/features/admin/admins/types/admin.types";
import type { IRole } from "@/features/admin/role/types/role.types";
import type { RoleMobileLoginSetting } from "@/features/admin/ip-mobile-blocked/types/systemSettingsTypes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

const roleMobileLoginSettingSchema = z.object({
  _id: z.string().optional(),
  role_id: z.string().optional(),
  role: z.enum(["admin", "superadmin"]).optional(),
  enabled: z.boolean(),
});

const updateSettingsSchema = z.object({
  mobile_login_enabled: z.boolean(),
  use_role_based_mobile_login: z.boolean().default(false),
  role_mobile_login_settings: z.array(roleMobileLoginSettingSchema).default([]),
});

// GET /api/admin/system-settings - Get current system settings
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const settings = await SystemSettingsModel.getCurrentSettings();

    // Populate role_id references for role settings
    const roleSettingsWithInfo: RoleMobileLoginSetting[] = await Promise.all(
      (settings.role_mobile_login_settings || []).map(async (setting: any) => {
        const result: RoleMobileLoginSetting = {
          _id: setting._id?.toString(),
          role_id: setting.role_id?.toString(),
          role: setting.role,
          enabled: setting.enabled,
        };

        // If this setting uses role_id, populate the role info
        if (setting.role_id) {
          const role = await RoleModel.findById(setting.role_id).select("role_name slug status") as IRole | null;
          if (role) {
            result.roleInfo = {
              _id: role._id.toString(),
              role_name: role.role_name,
              slug: role.slug,
              status: role.status,
            };
          }
        }

        return result;
      })
    );

    // Fetch updatedBy admin info if exists
    let updatedByInfo = undefined;
    if (settings.updatedBy) {
      const admin = await AdminModel.findById(settings.updatedBy.toString()).select("name email") as IAdmin | null;
      if (admin) {
        updatedByInfo = {
          _id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
        };
      }
    }

    return createSuccessResponse({
      _id: settings._id.toString(),
      mobile_login_enabled: settings.mobile_login_enabled,
      use_role_based_mobile_login: settings.use_role_based_mobile_login || false,
      role_mobile_login_settings: roleSettingsWithInfo,
      updatedBy: updatedByInfo,
      createdAt: settings.createdAt.toISOString(),
      updatedAt: settings.updatedAt.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT /api/admin/system-settings - Update system settings
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?._id) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const body = await validateRequestBody(request, updateSettingsSchema);
    await connectToDatabase();

    // Transform the role settings - convert role_id strings to ObjectId
    const transformedRoleSettings = (body.role_mobile_login_settings || []).map((setting) => ({
      role_id: setting.role_id,
      role: setting.role,
      enabled: setting.enabled,
    }));

    // Get or create settings
    let settings = await SystemSettingsModel.findOne().sort({ createdAt: -1 });
    if (!settings) {
      settings = await SystemSettingsModel.create({
        mobile_login_enabled: body.mobile_login_enabled,
        use_role_based_mobile_login: body.use_role_based_mobile_login,
        role_mobile_login_settings: transformedRoleSettings,
        updatedBy: session.user._id,
      });
    } else {
      settings.mobile_login_enabled = body.mobile_login_enabled;
      settings.use_role_based_mobile_login = body.use_role_based_mobile_login;
      settings.role_mobile_login_settings = transformedRoleSettings;
      settings.updatedBy = session.user._id;
      await settings.save();
    }

    // Populate role_id references for role settings in response
    const roleSettingsWithInfo: RoleMobileLoginSetting[] = await Promise.all(
      (settings.role_mobile_login_settings || []).map(async (setting: any) => {
        const result: RoleMobileLoginSetting = {
          _id: setting._id?.toString(),
          role_id: setting.role_id?.toString(),
          role: setting.role,
          enabled: setting.enabled,
        };

        // If this setting uses role_id, populate the role info
        if (setting.role_id) {
          const role = await RoleModel.findById(setting.role_id).select("role_name slug status") as IRole | null;
          if (role) {
            result.roleInfo = {
              _id: role._id.toString(),
              role_name: role.role_name,
              slug: role.slug,
              status: role.status,
            };
          }
        }

        return result;
      })
    );

    // Fetch updatedBy admin info if exists
    let updatedByInfo = undefined;
    if (settings.updatedBy) {
      const admin = await AdminModel.findById(settings.updatedBy.toString()).select("name email") as IAdmin | null;
      if (admin) {
        updatedByInfo = {
          _id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
        };
      }
    }

    return createSuccessResponse({
      _id: settings._id.toString(),
      mobile_login_enabled: settings.mobile_login_enabled,
      use_role_based_mobile_login: settings.use_role_based_mobile_login,
      role_mobile_login_settings: roleSettingsWithInfo,
      updatedBy: updatedByInfo,
      createdAt: settings.createdAt.toISOString(),
      updatedAt: settings.updatedAt.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
