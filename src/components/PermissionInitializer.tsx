"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { usePermissionStore } from "@/store/permission-store";

export function PermissionInitializer() {
  const { data: session, status } = useSession();
  const { fetchUserPermissions, isInitialized, clearPermissions } =
    usePermissionStore();

  useEffect(() => {
    // Clear permissions when user logs out
    if (status === "unauthenticated") {
      clearPermissions();
      return;
    }

    // Fetch permissions when user logs in and permissions haven't been initialized
    if (status === "authenticated" && session?.user?.token && !isInitialized) {
      fetchUserPermissions(session.user.token);
    }
  }, [
    status,
    session?.user?.token,
    isInitialized,
    fetchUserPermissions,
    clearPermissions,
  ]);

  // This component doesn't render anything
  return null;
}
