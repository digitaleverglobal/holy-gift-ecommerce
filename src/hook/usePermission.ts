import { useEffect } from "react";
import { usePermissionStore } from "@/store/permission-store";
import { PermissionCode } from "@/features/admin/permission/lib/constants";

interface UsePermissionReturn {
  hasPermission: (permissionCode: PermissionCode) => boolean;
  hasAnyPermission: (permissionCodes: PermissionCode[]) => boolean;
  hasAllPermissions: (permissionCodes: PermissionCode[]) => boolean;
  permissions: PermissionCode[];
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  initializePermissions: (token: string) => Promise<void>;
}

export function usePermission(): UsePermissionReturn {
  const {
    permissions,
    isLoading,
    isInitialized,
    error,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    fetchUserPermissions,
  } = usePermissionStore();

  const initializePermissions = async (token: string) => {
    if (!isInitialized && !isLoading) {
      await fetchUserPermissions(token);
    }
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    permissions,
    isLoading,
    isInitialized,
    error,
    initializePermissions,
  };
}

// Hook specifically for checking a single permission
export function useHasPermissionNew(permissionCode: PermissionCode) {
  const { hasPermission, isLoading, isInitialized, error } =
    usePermissionStore();
  console.log(`useHasPermissionNew`, {
    hasPermission: hasPermission(permissionCode),
    isLoading,
    isInitialized,
    error,
  });
  return {
    hasPermission: hasPermission(permissionCode),
    isLoading,
    isInitialized,
    error,
  };
}

// Hook for checking multiple permissions
export function useHasPermissionsNew(permissionCodes: PermissionCode[]) {
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isLoading,
    isInitialized,
    error,
  } = usePermissionStore();

  const permissionResults = permissionCodes.reduce((acc, code) => {
    acc[code] = hasPermission(code);
    return acc;
  }, {} as Record<PermissionCode, boolean>);
  console.log(`useHasPermissionsNew`, {
    permissions: permissionResults,
    hasAnyPermission: hasAnyPermission(permissionCodes),
    hasAllPermissions: hasAllPermissions(permissionCodes),
    isLoading,
    isInitialized,
    error,
  });
  return {
    permissions: permissionResults,
    hasAnyPermission: hasAnyPermission(permissionCodes),
    hasAllPermissions: hasAllPermissions(permissionCodes),
    isLoading,
    isInitialized,
    error,
  };
}
