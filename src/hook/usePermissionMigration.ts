// Utility to help migrate from old permission system to new one

import { PermissionCode } from "@/features/admin/permission/lib/constants";
import {
  useHasPermissionNew,
  useHasPermissionsNew,
} from "@/hook/usePermission";

/**
 * Drop-in replacement for old useHasPermission hook
 * Use this to quickly migrate existing code
 */
export function useHasPermissionMigration(
  session: any, // Not used anymore, kept for compatibility
  permissionCode: PermissionCode
) {
  const { hasPermission, isLoading, error } =
    useHasPermissionNew(permissionCode);

  return {
    hasPermission,
    isLoading,
    error: error ? new Error(error) : null,
  };
}

/**
 * Migration helper for multiple permissions
 */
export function useHasPermissionsMigration(
  session: any, // Not used anymore, kept for compatibility
  permissionCodes: PermissionCode[]
) {
  const result = useHasPermissionsNew(permissionCodes);

  return {
    hasPermission: result.permissions,
    isLoading: result.isLoading,
    error: result.error ? new Error(result.error) : null,
  };
}

/**
 * Helper function to check if permissions are ready
 * Use this in components that need to wait for permissions to load
 */
export function usePermissionsReady() {
  const { isInitialized, isLoading, error } = useHasPermissionNew(
    "DASHBOARD_VIEW" as PermissionCode
  );

  return {
    isReady: isInitialized && !isLoading,
    hasError: !!error,
    error,
  };
}
