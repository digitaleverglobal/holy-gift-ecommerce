import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { getServerAuthSession } from "@/lib/authOptions";

export interface NotificationViewer {
  userId: string;
  canSeeAll: boolean;
  permissions: string[];
}

export async function getNotificationViewer(): Promise<NotificationViewer | null> {
  const session = await getServerAuthSession();
  const userId = session?.user?._id || session?.user?.id;
  if (!userId) return null;

  if (
    session.user.role === "superadmin" ||
    session.user.role === "masteradmin"
  ) {
    return { userId, canSeeAll: true, permissions: [] };
  }

  await connectToDatabase();
  const admin = await AdminModel.findById(userId).populate({
    path: "admin_role",
    model: RoleModel,
    populate: { path: "permissions", model: PermissionModel },
  });

  if (!admin?.isActive) return null;

  const role = admin.admin_role as unknown as {
    permissions?: Array<{ permission_code?: string }>;
  };

  return {
    userId,
    canSeeAll: false,
    permissions: (role?.permissions || [])
      .map((permission) => permission.permission_code)
      .filter((code): code is string => Boolean(code)),
  };
}

export function canViewNotification(
  viewer: NotificationViewer,
  requiredPermission?: string,
  recipientUserIds?: string[],
) {
  if (recipientUserIds?.length && !recipientUserIds.includes(viewer.userId)) {
    return false;
  }
  return (
    viewer.canSeeAll ||
    !requiredPermission ||
    viewer.permissions.includes(requiredPermission)
  );
}
