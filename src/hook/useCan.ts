"use client";

import { useCallback } from "react";
import { useSession } from "next-auth/react";
import { useUserPermissionsStore } from "@/store/user-permission-store";
import type { PermissionCode } from "@/features/admin/permission/lib/constants";

/**
 * Returns `can(code | codes)` — true when the current user holds the code
 * (or ANY of the codes). Superadmin / masteradmin always pass, matching
 * StrictUserPermissionsWrapper.
 *
 * Use it where a wrapper doesn't fit: disabling a control, gating a handler,
 * or deciding whether a whole toolbar renders.
 *
 *   const can = useCan();
 *   <Button disabled={!can(PERMISSIONS.ORDER.PRODUCT_EDIT)} … />
 */
export function useCan() {
  const { data: session } = useSession();
  const permissionsMap = useUserPermissionsStore((s) => s.permissionsMap);
  const role = session?.user?.role;
  const isSuper = role === "superadmin" || role === "masteradmin";

  return useCallback(
    (code: PermissionCode | readonly PermissionCode[]) => {
      if (isSuper) return true;
      const codes = Array.isArray(code) ? code : [code];
      return codes.some((c) => permissionsMap[c] === true);
    },
    [isSuper, permissionsMap],
  );
}
