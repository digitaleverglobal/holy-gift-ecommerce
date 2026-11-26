import { PermissionCode } from "@/features/admin/permission/lib/constants";
import { PERMISSION_CATALOG } from "@/features/admin/permission/lib/catalog";
import { NextResponse } from "next/server";
import { getServerAuthSession } from "../authOptions";
import { AuthorizationError } from "../errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";

/** Codes from `codes` the current user does NOT hold (empty = allowed). */
export async function missingPermissions(
  codes: readonly PermissionCode[],
): Promise<PermissionCode[]> {
  const unique = [...new Set(codes)];
  if (unique.length === 0) return [];
  const result = (await hasPermission(unique)) as Record<string, boolean>;
  return unique.filter((code) => result[code] !== true);
}

/** "You don't have permission to: Add product, Remove product" */
export function permissionDeniedMessage(codes: readonly PermissionCode[]) {
  const labels = codes.map(
    (code) =>
      (PERMISSION_CATALOG as Record<string, { label: string }>)[code]?.label ??
      code,
  );
  return `You don't have permission to: ${labels.join(", ")}`;
}

/**
 * API-route guard: null when the user holds ANY of `codes`, otherwise a 403
 * JSON response to return as-is. Not logged in → also 403.
 *
 *   const denied = await permissionGate([PERMISSIONS.PRODUCT.EDIT]);
 *   if (denied) return denied;
 */
export async function permissionGate(
  codes: readonly PermissionCode[],
): Promise<NextResponse | null> {
  if (await hasAnyPermission(codes)) return null;
  const message = permissionDeniedMessage(codes.slice(0, 1));
  // Both `success` and `status` keys: routes here use either response shape.
  return NextResponse.json(
    { success: false, status: false, message },
    { status: 403 },
  );
}

/** True when the current user holds ANY of `codes` (superadmin/masteradmin always). */
export async function hasAnyPermission(
  codes: readonly PermissionCode[],
): Promise<boolean> {
  if (codes.length === 0) return true;
  const result = (await hasPermission([...codes])) as Record<string, boolean>;
  return codes.some((code) => result[code] === true);
}

/** True when the current user holds EVERY code in `codes`. */
export async function hasAllPermissions(
  codes: readonly PermissionCode[],
): Promise<boolean> {
  if (codes.length === 0) return true;
  const result = (await hasPermission([...codes])) as Record<string, boolean>;
  return codes.every((code) => result[code] === true);
}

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
