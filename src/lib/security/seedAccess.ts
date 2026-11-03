export const TOP_ADMIN_ROLES = ["superadmin", "masteradmin"];

/**
 * The seed routes set up a new database, before anyone can log in. Once a
 * superadmin or masteradmin exists, only they may run them again.
 */
export function canRunSeed(input: {
  role?: string | null;
  topAdminCount: number;
}): boolean {
  if (input.topAdminCount === 0) return true;
  return !!input.role && TOP_ADMIN_ROLES.includes(input.role);
}
