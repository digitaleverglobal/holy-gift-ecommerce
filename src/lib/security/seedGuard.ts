import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { canRunSeed, TOP_ADMIN_ROLES } from "./seedAccess";

/** Applies canRunSeed to the current request's session and database. */
export async function isSeedAllowed(): Promise<boolean> {
  await connectToDatabase();
  const session = await getServerAuthSession();
  const role = session?.user?.role;
  // A top admin may always seed; skip the count query
  if (role && TOP_ADMIN_ROLES.includes(role)) return true;
  const topAdminCount = await AdminModel.countDocuments({
    role: { $in: TOP_ADMIN_ROLES },
  });
  return canRunSeed({ role, topAdminCount });
}
