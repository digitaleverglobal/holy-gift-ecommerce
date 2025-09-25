"use client";

import { useSession } from "next-auth/react";
import { usePermissionStore } from "@/store/permission-store";
import { useCallback } from "react";

/**
 * Hook to manually refresh user permissions
 * Useful for components that need to refresh permissions on specific actions
 */
export function useRefreshPermissions() {
  const { data: session } = useSession();
  const { forceRefreshPermissions, isLoading } = usePermissionStore();

  const refreshPermissions = useCallback(async () => {
    if (session?.user?.token) {
      await forceRefreshPermissions(session.user.token);
    }
  }, [session?.user?.token, forceRefreshPermissions]);

  return {
    refreshPermissions,
    isRefreshing: isLoading,
  };
}
