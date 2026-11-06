/**
 * Server-side fraud check helper
 * Uses courier services directly without HTTP overhead
 * Returns data in the same format as the old API for compatibility
 */

import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import { resolveCourierCredentialUserId } from "./resolveCourierCredentialUserId";
import { PathaoService } from "@/lib/couriers/pathao";
import { SteadfastService } from "@/lib/couriers/steadfast";
import { RedxService } from "@/lib/couriers/redx";
import { PaperflyService } from "@/lib/couriers/paperfly";
import type { FraudCheckResult } from "@/lib/courier-history/fetchCourierHistory";

export type { FraudCheckResult };

const VALID_COURIERS = ["pathao", "steadfast", "redx", "paperfly"] as const;

// Hard ceiling per courier. `check()` can chain up to 4 sequential HTTP
// calls internally (login -> check -> re-login -> re-check on a 401), each
// with its own COURIER_HTTP_TIMEOUT_MS budget, so without this cap a single
// misbehaving courier could still stall the order-details page for tens of
// seconds. This bounds the whole order-details page load regardless of how
// slow an individual courier's API/login flow is.
const COURIER_CHECK_TIMEOUT_MS = 10000;

interface CourierCheckResult {
  total: number | null;
  success: number | null;
  failed: number | null;
  error?: string;
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  onTimeout: () => T
): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(onTimeout()), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(onTimeout());
      }
    );
  });
}

/**
 * Checks a single courier for fraud data
 */
async function checkCourier(
  userId: string,
  courier: typeof VALID_COURIERS[number],
  phone: string
): Promise<CourierCheckResult> {
  try {
    const record = await CourierCredentialModel.findOne({
      userId,
      courier,
      isActive: true,
    }).lean();

    if (!record) {
      return {
        total: null,
        success: null,
        failed: null,
        error: "Credentials not configured",
      };
    }

    let result: { total?: number; success?: number; failed?: number };

    switch (courier) {
      case "pathao": {
        const service = new PathaoService(userId);
        const data = await service.check(phone);
        return {
          total: data.total ?? null,
          success: data.success ?? null,
          failed: data.failed ?? null,
          error: data.error,
        };
      }
      case "steadfast": {
        const service = new SteadfastService(userId);
        const data = await service.check(phone);
        return {
          total: data.total ?? null,
          success: data.success ?? null,
          failed: data.failed ?? null,
          error: data.error,
        };
      }
      case "redx": {
        const service = new RedxService(userId);
        const data = await service.check(phone);
        return {
          total: data.total ?? null,
          success: data.success ?? null,
          failed: data.failed ?? null,
          error: data.error,
        };
      }
      case "paperfly": {
        const service = new PaperflyService(userId);
        const data = await service.check(phone);
        return {
          total: data.total ?? null,
          success: data.success ?? null,
          failed: data.failed ?? null,
          error: data.error,
        };
      }
      default:
        return {
          total: null,
          success: null,
          failed: null,
          error: "Unknown courier",
        };
    }
  } catch (error: any) {
    return {
      total: null,
      success: null,
      failed: null,
      error: error?.message || "Unknown error",
    };
  }
}

/**
 * Fetches fraud check data for a phone number (server-side)
 * Returns data in the same format as the old API for compatibility
 *
 * @param phone - Customer phone number
 * @param userId - User ID for fetching credentials
 * @returns FraudCheckResult in the old API format
 */
export async function fetchFraudCheckServer(
  phone: string,
  userId?: string
): Promise<FraudCheckResult> {
  await connectToDatabase();

  // Default values
  const result: FraudCheckResult = {
    mobile_number: phone,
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

  if (!userId) {
    // No user ID provided, return zeros
    return result;
  }

  try {
    const credentialUserId =
      (await resolveCourierCredentialUserId(userId)) || userId;

    // Get enabled couriers for the credential-owning account
    const courierRecords = await CourierCredentialModel.find({
      userId: credentialUserId,
      isActive: true,
    }).lean();

    const enabledCouriers = courierRecords.map((r) => r.courier);
    const couriersToCheck =
      enabledCouriers.length > 0 ? enabledCouriers : VALID_COURIERS;

    // Check all couriers, each capped so one slow/unresponsive courier
    // can't stall the whole order-details page load
    const checks = await Promise.all(
      couriersToCheck.map((courier) =>
        withTimeout(
          checkCourier(credentialUserId, courier as typeof VALID_COURIERS[number], phone),
          COURIER_CHECK_TIMEOUT_MS,
          () => ({
            total: null,
            success: null,
            failed: null,
            error: "Courier check timed out",
          })
        )
      )
    );

    // Aggregate results
    let totalParcels = 0;
    let totalDelivered = 0;
    let totalCancel = 0;

    for (const check of checks) {
      if (check.error || check.total === null) {
        continue;
      }

      // Find which courier this result belongs to
      const courierIndex = couriersToCheck.findIndex((_, i) => checks[i] === check);
      const courierName = couriersToCheck[courierIndex];

      // Map to API key names
      const apiKey =
        courierName === "pathao"
          ? "Pathao"
          : courierName === "steadfast"
          ? "Steadfast"
          : courierName === "redx"
          ? "RedX"
          : "Paperfly";

      result.apis[apiKey] = {
        total_parcels: check.total,
        total_delivered_parcels: check.success ?? 0,
        total_cancelled_parcels: check.failed ?? 0,
      };

      totalParcels += check.total;
      totalDelivered += check.success ?? 0;
      totalCancel += check.failed ?? 0;
    }

    result.total_parcels = totalParcels;
    result.total_delivered = totalDelivered;
    result.total_cancel = totalCancel;
  } catch (error) {
    console.error("Error in fetchFraudCheckServer:", error);
    // Return default values on error
  }

  return result;
}
