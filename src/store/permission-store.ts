import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PermissionCode } from "@/features/admin/permission/lib/constants";

interface UserPermissions {
  permissions: PermissionCode[];
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  lastFetchTime: number;

  // Actions
  setPermissions: (permissions: PermissionCode[]) => void;
  fetchUserPermissions: (token: string) => Promise<void>;
  forceRefreshPermissions: (token: string) => Promise<void>;
  clearPermissions: () => void;
  hasPermission: (permissionCode: PermissionCode) => boolean;
  hasAnyPermission: (permissionCodes: PermissionCode[]) => boolean;
  hasAllPermissions: (permissionCodes: PermissionCode[]) => boolean;
}

export const usePermissionStore = create<UserPermissions>()(
  persist(
    (set, get) => ({
      permissions: [],
      isLoading: false,
      isInitialized: false,
      error: null,
      lastFetchTime: 0,

      setPermissions: (permissions: PermissionCode[]) => {
        set({
          permissions,
          isInitialized: true,
          isLoading: false,
          error: null,
          lastFetchTime: Date.now(),
        });
      },

      fetchUserPermissions: async (token: string) => {
        set({ isLoading: true, error: null });
        console.log(`fetchUserPermissions`);
        try {
          const response = await fetch(
            "/api/admin/permissions/user-permissions",
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!response.ok) {
            throw new Error(
              `Failed to fetch permissions: ${response.statusText}`,
            );
          }

          // Guard against non-JSON responses (e.g. HTML error pages from reverse proxy)
          const contentType = response.headers.get("content-type") || "";
          if (!contentType.includes("application/json")) {
            throw new Error(
              `Unexpected response format (${contentType || "unknown"})`,
            );
          }

          const result = await response.json();

          console.log("working with permissions", result.data);
          if (result.success && Array.isArray(result.data)) {
            set({
              permissions: result.data,
              isLoading: false,
              isInitialized: true,
              error: null,
              lastFetchTime: Date.now(),
            });
          } else {
            throw new Error("Invalid permissions response format");
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({
            permissions: [],
            isLoading: false,
            isInitialized: true,
            error: errorMessage,
            lastFetchTime: Date.now(),
          });
          console.error("Error fetching user permissions:", error);
        }
      },

      forceRefreshPermissions: async (token: string) => {
        // Force refresh by temporarily setting isInitialized to false
        set({ isInitialized: false });
        const { fetchUserPermissions } = get();
        await fetchUserPermissions(token);
      },

      clearPermissions: () => {
        set({
          permissions: [],
          isLoading: false,
          isInitialized: false,
          error: null,
          lastFetchTime: 0,
        });
      },

      hasPermission: (permissionCode: PermissionCode) => {
        const { permissions } = get();
        console.log(JSON.stringify(permissions, null, 2));
        return permissions.includes(permissionCode);
      },

      hasAnyPermission: (permissionCodes: PermissionCode[]) => {
        const { permissions } = get();
        return permissionCodes.some((code) => permissions.includes(code));
      },

      hasAllPermissions: (permissionCodes: PermissionCode[]) => {
        const { permissions } = get();
        return permissionCodes.every((code) => permissions.includes(code));
      },
    }),
    {
      name: "user-permissions-store",
      // Only persist permissions, initialization state, and last fetch time
      partialize: (state) => ({
        permissions: state.permissions,
        isInitialized: state.isInitialized,
        lastFetchTime: state.lastFetchTime,
      }),
    },
  ),
);
