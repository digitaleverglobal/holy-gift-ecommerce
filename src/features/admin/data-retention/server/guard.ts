import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

/**
 * Data cleanup is masteradmin-only, like safe mode. This is a role check, not
 * hasPermission: superadmin passes every permission check, and must not be
 * able to delete company data.
 */
export async function requireMasterAdmin() {
  const session = await getServerAuthSession();
  if (!session?.user) throw new AuthorizationError("Unauthorized");
  if (session.user.role !== "masteradmin") {
    throw new AuthorizationError("Forbidden - MasterAdmin only");
  }
  return session;
}
