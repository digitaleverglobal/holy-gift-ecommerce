import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";

const CACHE_DURATION_MS = 60_000;
const userIdCache = new Map<
  string,
  { userId: string | null; expiresAt: number }
>();

/**
 * Use the requested account when it has active courier credentials; otherwise
 * use an active superadmin/masteradmin account that has configured credentials.
 */
export async function resolveCourierCredentialUserId(
  preferredUserId?: string,
): Promise<string | null> {
  await connectToDatabase();

  const cacheKey = preferredUserId || "__system__";
  const cached = userIdCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.userId;
  }

  if (preferredUserId) {
    const ownCredentials = await CourierCredentialModel.exists({
      userId: preferredUserId,
      isActive: true,
    });

    if (ownCredentials) {
      userIdCache.set(cacheKey, {
        userId: preferredUserId,
        expiresAt: Date.now() + CACHE_DURATION_MS,
      });
      return preferredUserId;
    }
  }

  const privilegedAdmins = await AdminModel.find({
    role: { $in: ["superadmin", "masteradmin"] },
    isActive: true,
  })
    .select("_id")
    .lean()
    .exec();
  const privilegedAdminIds = privilegedAdmins.map((admin) => admin._id);

  const configuredCredential = privilegedAdminIds.length
    ? await CourierCredentialModel.findOne({
        userId: { $in: privilegedAdminIds },
        isActive: true,
      })
        .select("userId")
        .lean()
        .exec()
    : null;
  const credentialRecord = Array.isArray(configuredCredential)
    ? configuredCredential[0]
    : configuredCredential;
  const credentialUserId = credentialRecord?.userId?.toString() || null;
  const resolvedUserId = credentialUserId || preferredUserId || null;

  userIdCache.set(cacheKey, {
    userId: resolvedUserId,
    expiresAt: Date.now() + CACHE_DURATION_MS,
  });

  return resolvedUserId;
}
