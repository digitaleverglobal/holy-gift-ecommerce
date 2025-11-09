"use client";

import { useUserPermissionsStore } from "@/store/user-permission-store";
import { useEffect } from "react";

interface UserPermissionsSetterProps {
  permissions: string[];
}

export function UserPermissionsSetter({
  permissions,
}: UserPermissionsSetterProps) {
  const setUserPermissions = useUserPermissionsStore(
    (state) => state.setUserPermissions
  );
  useEffect(() => {
    setUserPermissions(permissions);
  }, [permissions, setUserPermissions]);

  return null;
}
