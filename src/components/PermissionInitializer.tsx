"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { usePermissionStore } from "@/store/permission-store";

export function PermissionInitializer() {
  const { data: session, status } = useSession();
  const {
    fetchUserPermissions,
    forceRefreshPermissions,
    isInitialized,
    clearPermissions,
    lastFetchTime,
  } = usePermissionStore();
  const hasInitializedOnMount = useRef(false);

  // Function to check if permissions need refreshing
  const shouldRefreshPermissions = () => {
    const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes
    const now = Date.now();
    return now - lastFetchTime > REFRESH_INTERVAL;
  };

  useEffect(() => {
    // Clear permissions when user logs out
    if (status === "unauthenticated") {
      clearPermissions();
      hasInitializedOnMount.current = false;
      return;
    }

    // Fetch permissions when user logs in
    if (status === "authenticated" && session?.user?.token) {
      // Always fetch on page reload (when component mounts for first time in session)
      // or when permissions haven't been initialized yet
      // or when enough time has passed since last fetch
      if (
        !hasInitializedOnMount.current ||
        !isInitialized ||
        shouldRefreshPermissions()
      ) {
        fetchUserPermissions(session.user.token);
        hasInitializedOnMount.current = true;
      }
    }
  }, [
    status,
    session?.user?.token,
    isInitialized,
    lastFetchTime,
    fetchUserPermissions,
    clearPermissions,
  ]);

  // Handle page visibility change to refresh permissions when user comes back to tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        !document.hidden &&
        status === "authenticated" &&
        session?.user?.token &&
        shouldRefreshPermissions()
      ) {
        forceRefreshPermissions(session.user.token);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [status, session?.user?.token, forceRefreshPermissions, lastFetchTime]);

  // This component doesn't render anything
  return null;
}
