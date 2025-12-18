/**
 * Shared courier history fetching utility
 * Used by both proxy API and server-side routes
 */

interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
}

export interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  apis: {
    Pathao: CourierData;
    Steadfast: CourierData;
    RedX: CourierData;
    Paperfly: CourierData;
  };
}

/**
 * Fetches courier history from third-party API
 * @param mobileNumber - Customer phone number
 * @returns Courier history data with fallback to empty data on error
 */
export async function fetchCourierHistoryFromAPI(
  mobileNumber: string
): Promise<FraudCheckResult> {
  try {
    // Add timeout to prevent hanging requests - 10 seconds for slow third-party API
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(`https://ci.aisheba.com/api/${mobileNumber}`, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(
        `Courier API returned status ${response.status} for ${mobileNumber}`
      );
      throw new Error(`API request failed with status ${response.status}`);
    }

    const details = await response.json();
    const Summaries = details?.data?.Summaries || {};

    // Safely extract values with fallbacks
    const steadfast = Summaries.Steadfast || {};
    const redx = Summaries.RedX || {};
    const pathao = Summaries.Pathao || {};
    const paperfly = Summaries.Paperfly || {};

    // Calculate totals
    const totalParcels =
      (steadfast["Total Parcels"] || 0) +
      (redx["Total Parcels"] || 0) +
      (pathao["Total Delivery"] || 0) +
      (paperfly["Total Parcels"] || 0);

    const totalDelivered =
      (steadfast["Delivered Parcels"] || 0) +
      (redx["Delivered Parcels"] || 0) +
      (pathao["Successful Delivery"] || 0) +
      (paperfly["Delivered Parcels"] || 0);

    const totalCancel =
      (steadfast["Canceled Parcels"] || 0) +
      (redx["Canceled Parcels"] || 0) +
      (pathao["Canceled Delivery"] || 0) +
      (paperfly["Canceled Parcels"] || 0);

    return {
      mobile_number: mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      apis: {
        Pathao: {
          total_parcels: pathao["Total Delivery"] || 0,
          total_delivered_parcels: pathao["Successful Delivery"] || 0,
          total_cancelled_parcels: pathao["Canceled Delivery"] || 0,
        },
        Steadfast: {
          total_parcels: steadfast["Total Parcels"] || 0,
          total_delivered_parcels: steadfast["Delivered Parcels"] || 0,
          total_cancelled_parcels: steadfast["Canceled Parcels"] || 0,
        },
        RedX: {
          total_parcels: redx["Total Parcels"] || 0,
          total_delivered_parcels: redx["Delivered Parcels"] || 0,
          total_cancelled_parcels: redx["Canceled Parcels"] || 0,
        },
        Paperfly: {
          total_parcels: paperfly["Total Parcels"] || 0,
          total_delivered_parcels: paperfly["Delivered Parcels"] || 0,
          total_cancelled_parcels: paperfly["Canceled Parcels"] || 0,
        },
      },
    };
  } catch (error) {
    // Log different error types differently
    if (error instanceof Error && error.name === "AbortError") {
      console.warn(
        `Courier API timeout for ${mobileNumber} - returning empty data`
      );
    } else {
      console.error(
        `Error fetching courier history for ${mobileNumber}:`,
        error
      );
    }

    // Return fallback data in case of error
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
}
