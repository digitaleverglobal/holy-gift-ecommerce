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
 * Fetches courier history from fraud detection API
 * @param mobileNumber - Customer phone number
 * @returns Courier history data with fallback to empty data on error
 */
export async function fetchCourierHistoryFromAPI(
  mobileNumber: string
): Promise<FraudCheckResult> {
  try {
    // API Key for fraud detection service
    const apiKey = process.env.FRAUD_CHECKER_API_KEY;

    // Format phone number: remove +88, 88, or 0 prefix and ensure it starts with 01
    let cleanPhone = mobileNumber.replace(/\D/g, ""); // Remove non-digits
    if (cleanPhone.startsWith("88")) {
      cleanPhone = cleanPhone.substring(2); // Remove 88 prefix
    }
    if (!cleanPhone.startsWith("0")) {
      cleanPhone = "0" + cleanPhone; // Add 0 prefix if missing
    }

    // Add timeout to prevent hanging requests - 15 seconds for fraud detection API
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    // Prepare FormData with phone number
    const formData = new FormData();
    formData.append("phone", cleanPhone);

    const response = await fetch("https://fraudchecker.link/api/v1/qc/", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      // Handle specific error cases
      if (response.status === 401) {
        console.error("Fraud Checker API: Authorization header missing");
      } else if (response.status === 403) {
        console.error("Fraud Checker API: Invalid API key");
      } else if (response.status === 400) {
        console.error("Fraud Checker API: Phone number is required");
      }

      console.warn(
        `Fraud Checker API returned status ${response.status} for ${mobileNumber}`
      );
      throw new Error(`API request failed with status ${response.status}`);
    }

    const data = await response.json();

    // Helper function to safely parse numeric values (handles strings and numbers)
    const parseNum = (val: any): number => {
      if (typeof val === "number") return val;
      if (typeof val === "string") return parseInt(val, 10) || 0;
      return 0;
    };

    // The new API returns data directly in the expected format
    // Ensure all required courier services exist with fallbacks
    const apis = data.apis || {};

    // Map API courier names to our expected format
    const pathao = apis.Pathao || {};
    const steadfast = apis.Steadfast || {};
    const paperfly = apis.Paperfly || {};
    const redx = apis.Redex || apis.RedX || {}; // API uses "Redex" instead of "RedX"

    const totalParcels = parseNum(data.total_parcels);
    const totalDelivered = parseNum(data.total_delivered);
    const totalCancel = parseNum(data.total_cancel);

    // If no data found (all zeros), return empty data structure
    if (totalParcels === 0 && totalDelivered === 0 && totalCancel === 0) {
      return {
        mobile_number: data.mobile_number || mobileNumber,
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

    return {
      mobile_number: data.mobile_number || mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      apis: {
        Pathao: {
          total_parcels: parseNum(pathao.total_parcels),
          total_delivered_parcels: parseNum(pathao.total_delivered_parcels),
          total_cancelled_parcels: parseNum(pathao.total_cancelled_parcels),
        },
        Steadfast: {
          total_parcels: parseNum(steadfast.total_parcels),
          total_delivered_parcels: parseNum(steadfast.total_delivered_parcels),
          total_cancelled_parcels: parseNum(steadfast.total_cancelled_parcels),
        },
        RedX: {
          total_parcels: parseNum(redx.total_parcels),
          total_delivered_parcels: parseNum(redx.total_delivered_parcels),
          total_cancelled_parcels: parseNum(redx.total_cancelled_parcels),
        },
        Paperfly: {
          total_parcels: parseNum(paperfly.total_parcels),
          total_delivered_parcels: parseNum(paperfly.total_delivered_parcels),
          total_cancelled_parcels: parseNum(paperfly.total_cancelled_parcels),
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
