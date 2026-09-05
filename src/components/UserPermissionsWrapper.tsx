"use client";

import { useUserPermissionsStore } from "@/store/user-permission-store";
import { useSession } from "next-auth/react";

interface UserPermissionsWrapperProps {
  children: React.ReactNode;
  permission: string | string[];
  loader?: React.ReactNode;
  fallback?: React.ReactNode;
  showLoader?: boolean;
}

export function UserPermissionsWrapper({
  children,
  permission,
  loader,
  fallback,
  showLoader = true,
}: UserPermissionsWrapperProps) {
  const { permissionsMap } = useUserPermissionsStore();

  // Show loader while permissions are being loaded (empty object initially)
  if (Object.keys(permissionsMap).length === 0 && showLoader) {
    return loader || <div>Loading...</div>;
  }

  // O(1) lookup instead of O(n)
  const requiredPermissions = Array.isArray(permission)
    ? permission
    : [permission];
  const hasPermission = requiredPermissions.some(
    (permissionCode) => permissionsMap[permissionCode] === true,
  );

  if (hasPermission) {
    return <>{children}</>;
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  return null;
}

interface StrictUserPermissionsWrapperProps {
  children: React.ReactNode;
  permission: string | string[];
  fallback?: React.ReactNode;
}

export function StrictUserPermissionsWrapper({
  children,
  permission,
  fallback,
}: StrictUserPermissionsWrapperProps) {
  const { data: session } = useSession();

  const { permissionsMap } = useUserPermissionsStore();

  // Handle superadmin and masteradmin - they have access to everything
  if (
    session?.user?.role === "superadmin" ||
    session?.user?.role === "masteradmin"
  ) {
    return <>{children}</>;
  }

  // O(1) lookup
  const requiredPermissions = Array.isArray(permission)
    ? permission
    : [permission];
  const hasPermission = requiredPermissions.some(
    (permissionCode) => permissionsMap[permissionCode] === true,
  );

  if (hasPermission) {
    return <>{children}</>;
  }

  return fallback ? <>{fallback}</> : null;
}
