import { useUserPermissionsStore } from "@/store/user-permission-store";


interface UseUserPermissionsReturn {
  userPermissions: string[];
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
}

export function useUserPermissions(): UseUserPermissionsReturn {
  const { userPermissions } = useUserPermissionsStore();

  const hasPermission = (permission: string): boolean => {
    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some((permission) => userPermissions.includes(permission));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every((permission) => userPermissions.includes(permission));
  };

  return {
    userPermissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}

// Hook specifically for checking a single permission
export function useHasUserPermission(permission: string) {
  const { userPermissions } = useUserPermissionsStore();

  return {
    hasPermission: userPermissions.includes(permission),
    userPermissions,
  };
}

// Hook for checking multiple permissions
export function useHasUserPermissions(permissions: string[]) {
  const { userPermissions } = useUserPermissionsStore();

  const permissionResults = permissions.reduce((acc, permission) => {
    acc[permission] = userPermissions.includes(permission);
    return acc;
  }, {} as Record<string, boolean>);

  return {
    permissions: permissionResults,
    hasAnyPermission: permissions.some((permission) => userPermissions.includes(permission)),
    hasAllPermissions: permissions.every((permission) => userPermissions.includes(permission)),
    userPermissions,
  };
}