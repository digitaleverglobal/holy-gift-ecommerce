import { PermissionCode } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "../authOptions";
import { AuthorizationError } from "../errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";

export async function hasPermission(
  actionCodes: PermissionCode | PermissionCode[]
): Promise<boolean | Record<PermissionCode, boolean>> {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user || !session.user.role) {
      throw new AuthorizationError("Unauthorized");
    }

    // Superadmin and masteradmin bypass all permission checks
    if (session.user.role === "superadmin" || session.user.role === "masteradmin") {
      if (Array.isArray(actionCodes)) {
        return actionCodes.reduce((acc: Record<string, boolean>, code) => {
          acc[code] = true;
          return acc;
        }, {});
      } else {
        return true;
      }
    }

    await connectToDatabase();

    const admin = await AdminModel.findById(session.user._id);
    if (!admin || !admin.isActive) {
      throw new AuthorizationError("User is inactive or not found");
    }

    // Assuming session.role is the slug or lowercase role_name
    const role = await RoleModel.findById(admin.admin_role).populate({
      path: "permissions",
      model: PermissionModel,
    });
    if (!role) {
      throw new Error("Role not found");
    }

    const userPermissions = role.permissions.map(
      (perm: any) => perm.permission_code
    );

    if (Array.isArray(actionCodes)) {
      return actionCodes.reduce((acc: Record<string, boolean>, code) => {
        acc[code] = userPermissions.includes(code);
        return acc;
      }, {});
    } else {
      return userPermissions.includes(actionCodes);
    }
  } catch (error) {
    console.error("Permission check error:", error);
    if (Array.isArray(actionCodes)) {
      return actionCodes.reduce((acc: Record<string, boolean>, code) => {
        acc[code] = false;
        return acc;
      }, {});
    } else {
      return false;
    }
  }
}
