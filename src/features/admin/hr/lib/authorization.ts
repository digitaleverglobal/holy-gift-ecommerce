import { AuthorizationError } from "@/lib/errors/custom-errors";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
export async function requireEmployeePermission(
  userId: string,
  permission: string,
) {
  const result = await checkUserPermission(userId, permission);
  if (!result.hasPermission)
    throw new AuthorizationError(
      "You do not have permission to perform this action",
    );
}

export async function requireAnyEmployeePermission(
  userId: string,
  permissions: string[],
) {
  const checks = await Promise.all(
    permissions.map((permission) => checkUserPermission(userId, permission)),
  );
  if (!checks.some((result) => result.hasPermission))
    throw new AuthorizationError(
      "You do not have permission to perform this action",
    );
}
