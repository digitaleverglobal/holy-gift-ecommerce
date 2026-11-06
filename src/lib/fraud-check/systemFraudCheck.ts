/**
 * System-level fraud check helper for server-side use
 * Uses the first available superadmin's credentials for courier checks
 * Used by order API (customer-facing, unauthenticated)
 */

import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { fetchFraudCheckServer } from "./serverFetchFraudCheck";
import type { FraudCheckResult } from "@/lib/courier-history/fetchCourierHistory";

let systemUserId: string | null = null;
let userIdFetched = false;

/**
 * Gets the system user ID for fraud checking (first superadmin)
 * Caches the result to avoid repeated database queries
 */
export async function getSystemUserId(): Promise<string | null> {
  if (userIdFetched && systemUserId) {
    return systemUserId;
  }

  try {
    await connectToDatabase();

    const superadmin = await AdminModel.findOne({ role: "superadmin" })
      .select("_id")
      .lean()
      .exec();

    if (
      superadmin &&
      typeof superadmin === "object" &&
      !Array.isArray(superadmin) &&
      superadmin._id
    ) {
      systemUserId = superadmin._id.toString();
      userIdFetched = true;
      return systemUserId;
    }

    console.warn("No superadmin found for system fraud check");
    return null;
  } catch (error) {
    console.error("Error fetching system user ID:", error);
    return null;
  }
}

/**
 * System-level fraud check function
 * Fetches courier history using system credentials
 *
 * @param mobileNumber - Customer phone number to check
 * @returns Fraud check result with aggregated courier data
 */
export async function fetchFraudCheckSystem(
  mobileNumber: string
): Promise<FraudCheckResult> {
  try {
    const systemUserId = await getSystemUserId();

    if (!systemUserId) {
      console.warn("No system user available for fraud check, returning empty result");
      return getEmptyResult(mobileNumber);
    }

    return await fetchFraudCheckServer(mobileNumber, systemUserId);
  } catch (error) {
    console.error("Error in system fraud check:", error);
    return getEmptyResult(mobileNumber);
  }
}

/**
 * Returns empty fraud check result (fallback)
 */
function getEmptyResult(mobileNumber: string): FraudCheckResult {
  return {
    mobile_number: mobileNumber,
    total_parcels: 0,
    total_delivered: 0,
    total_cancel: 0,
    apis: {
      Pathao: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
      },
      Steadfast: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
      },
      RedX: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
      },
      Paperfly: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
      },
    },
  };
}
