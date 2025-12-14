"use client";

import { useUserPermissionsStore } from "@/store/user-permission-store";
import { useSession } from "next-auth/react";

interface UserPermissionsWrapperProps {
  children: React.ReactNode;
  permission: string;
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
  console.log("Rendering UserPermissionsWrapper for permission:", permission);
  const { permissionsMap } = useUserPermissionsStore();

  console.log("Current permissionsMap:", permissionsMap);

  // Show loader while permissions are being loaded (empty object initially)
  if (Object.keys(permissionsMap).length === 0 && showLoader) {
    return loader || <div>Loading...</div>;
  }

  // O(1) lookup instead of O(n)
  const hasPermission = permissionsMap[permission] === true;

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
  permission: string;
  fallback?: React.ReactNode;
}

export function StrictUserPermissionsWrapper({
  children,
  permission,
  fallback,
}: StrictUserPermissionsWrapperProps) {
  const { data: session } = useSession();
  console.log(
    "Rendering StrictUserPermissionsWrapper for permission:",
    permission
  );

  const { permissionsMap } = useUserPermissionsStore();
  console.log("Current permissionsMap:", permissionsMap);

  // Handle superadmin - they have access to everything
  if (session?.user?.role === "superadmin") {
    return <>{children}</>;
  }

  // O(1) lookup
  const hasPermission = permissionsMap[permission] === true;

  if (hasPermission) {
    return <>{children}</>;
  }

  return fallback ? <>{fallback}</> : null;
}
