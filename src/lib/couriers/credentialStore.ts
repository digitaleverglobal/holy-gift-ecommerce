import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import type {
  CourierType,
  ICourierCredential,
} from "@/features/admin/courier-credentials/types/courier-credential.types";

/**
 * Courier credentials are shared by the whole company: the courier ratings on
 * the order table, order details, fraud checker and storefront are the same
 * whoever is logged in.
 *
 * Records still carry the userId of whoever saved them, and older ones were
 * saved per admin, so one courier can have several. Each courier is chosen on
 * its own: the most recently updated active record wins. Picking one account
 * for every courier instead broke ratings when that account held an outdated
 * login for one courier and none at all for another.
 */
export async function findSharedCourierCredential(
  courier: CourierType,
): Promise<ICourierCredential | null> {
  await connectToDatabase();
  return CourierCredentialModel.findOne({ courier, isActive: true })
    .sort({ updatedAt: -1, _id: -1 })
    .lean<ICourierCredential>();
}

/** Couriers with active shared credentials. */
export async function listConfiguredCouriers(): Promise<CourierType[]> {
  await connectToDatabase();
  return CourierCredentialModel.distinct("courier", { isActive: true });
}

/**
 * Stores a courier session (token, cookies) on the shared record, so the next
 * request reuses the login instead of logging in again. Writing it also keeps
 * that record the most recently updated one, so the choice stays stable.
 */
export async function saveSharedCourierAuthData(
  courier: CourierType,
  authData: Record<string, unknown>,
): Promise<void> {
  const record = await findSharedCourierCredential(courier);
  if (!record) return;
  await CourierCredentialModel.updateOne(
    { _id: record._id },
    { $set: { authData } },
  );
}
