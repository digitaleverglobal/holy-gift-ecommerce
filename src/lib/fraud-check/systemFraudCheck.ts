/**
 * System-level fraud check helper for server-side use
 * Uses an active privileged account with configured courier credentials
 * Used by order API (customer-facing, unauthenticated)
 */

import { fetchFraudCheckServer } from "./serverFetchFraudCheck";
import { resolveCourierCredentialUserId } from "./resolveCourierCredentialUserId";
import type { FraudCheckResult } from "@/lib/courier-history/fetchCourierHistory";

/**
 * Gets an active privileged account that has courier credentials configured.
 */
export async function getSystemUserId(): Promise<string | null> {
  return resolveCourierCredentialUserId();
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
