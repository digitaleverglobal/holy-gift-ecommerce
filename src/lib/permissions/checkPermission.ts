import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/database/models";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import mongoose from "mongoose";

interface PermissionCheckResult {
  hasPermission: boolean;
  isSuperAdmin: boolean;
  isMasterAdmin: boolean;
  userId: string | null;
}

/**
 * Check if a user has a specific permission
 * @param userId - The ID of the user to check
 * @param permissionCode - The permission code to check (e.g., "ORDER_ALL")
 * @returns Object containing permission status, superadmin status, and userId
 */
export async function checkUserPermission(
  userId: string,
  permissionCode: string
): Promise<PermissionCheckResult> {
  try {
    await connectToDatabase();

    // Fetch the admin user with their role
    const admin = await AdminModel.findById(userId).populate({
      path: "admin_role",
      model: RoleModel,
      populate: {
        path: "permissions",
        model: PermissionModel,
      },
    });

    if (!admin) {
      return {
        hasPermission: false,
        isSuperAdmin: false,
        isMasterAdmin: false,
        userId: null,
      };
    }

    // Check if user is superadmin or masteradmin - they have all permissions
    if (admin.role === "superadmin" || admin.role === "masteradmin") {
      return {
        hasPermission: true,
        isSuperAdmin: admin.role === "superadmin",
        isMasterAdmin: admin.role === "masteradmin",
        userId: userId,
      };
    }

    // Check if admin has the required permission through their role
    if (admin.admin_role && typeof admin.admin_role === "object") {
      const role = admin.admin_role as any;

      if (role.permissions && Array.isArray(role.permissions)) {
        const hasPermission = role.permissions.some(
          (permission: any) => permission.permission_code === permissionCode
        );

        return {
          hasPermission,
          isSuperAdmin: false,
          isMasterAdmin: false,
          userId: userId,
        };
      }
    }

    return {
      hasPermission: false,
      isSuperAdmin: false,
      isMasterAdmin: false,
      userId: userId,
    };
  } catch (error) {
    console.error("Error checking user permission:", error);
    return {
      hasPermission: false,
      isSuperAdmin: false,
      isMasterAdmin: false,
      userId: null,
    };
  }
}
