import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PermissionCode } from "@/features/admin/permission/lib/constants";

interface UserPermissions {
  permissions: PermissionCode[];
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  // Actions
  setPermissions: (permissions: PermissionCode[]) => void;
  fetchUserPermissions: (token: string) => Promise<void>;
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

      setPermissions: (permissions: PermissionCode[]) => {
        set({
          permissions,
          isInitialized: true,
          isLoading: false,
          error: null,
        });
      },

      fetchUserPermissions: async (token: string) => {
        set({ isLoading: true, error: null });

        try {
          const response = await fetch(
            "/api/admin/permissions/user-permissions",
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (!response.ok) {
            throw new Error(
              `Failed to fetch permissions: ${response.statusText}`
            );
          }

          const result = await response.json();

          if (result.success && Array.isArray(result.data)) {
            set({
              permissions: result.data,
              isLoading: false,
              isInitialized: true,
              error: null,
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
          });
          console.error("Error fetching user permissions:", error);
        }
      },

      clearPermissions: () => {
        set({
          permissions: [],
          isLoading: false,
          isInitialized: false,
          error: null,
        });
      },

      hasPermission: (permissionCode: PermissionCode) => {
        const { permissions } = get();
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
      // Only persist permissions and initialization state
      partialize: (state) => ({
        permissions: state.permissions,
        isInitialized: state.isInitialized,
      }),
    }
  )
);
