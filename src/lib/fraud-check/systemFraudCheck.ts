/**
 * System-level fraud check helper for server-side use
 * Uses the company-wide courier credentials (lib/couriers/credentialStore.ts)
 * Used by order API (customer-facing, unauthenticated)
 */

import { fetchFraudCheckServer } from "./serverFetchFraudCheck";
import type { FraudCheckResult } from "@/lib/courier-history/fetchCourierHistory";

/**
 * System-level fraud check function
 *
 * @param mobileNumber - Customer phone number to check
 * @returns Fraud check result with aggregated courier data
 */
export async function fetchFraudCheckSystem(
  mobileNumber: string
): Promise<FraudCheckResult> {
  try {
    return await fetchFraudCheckServer(mobileNumber);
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
