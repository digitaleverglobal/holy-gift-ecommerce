import { create } from "zustand";

interface UserPermissionsState {
    userPermissions: string[];
    permissionsMap: Record<string, true>; // O(1) lookup
    setUserPermissions: (permissions: string[]) => void;
}

export const useUserPermissionsStore = create<UserPermissionsState>()((set) => ({
    userPermissions: [],
    permissionsMap: {},
    setUserPermissions: (permissions) => {
        // Create a map for O(1) lookups
        const permissionsMap = permissions.reduce((acc, permission) => {
            acc[permission] = true;
            return acc;
        }, {} as Record<string, true>);

        set({
            userPermissions: permissions,
            permissionsMap
        });
    },
}));