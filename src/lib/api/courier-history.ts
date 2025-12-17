// Courier History API Client for Frontend
// This utility handles fetching courier history from third-party API on the frontend

export interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
  success_rate?: number;
  cancel_rate?: number;
}

export interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate?: number;
  cancel_rate?: number;
  apis: {
    Pathao: CourierData;
    Steadfast: CourierData;
    RedX: CourierData;
    Paperfly: CourierData;
  };
}

// Cache to prevent duplicate fetches for the same phone number
const courierHistoryCache = new Map<
  string,
  {
    data: FraudCheckResult;
    timestamp: number;
  }
>();

// Track in-flight requests to prevent duplicate concurrent fetches
const inflightRequests = new Map<string, Promise<FraudCheckResult>>();

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Fetches courier history for a given mobile number
 * Uses backend proxy API to avoid CORS issues
 * Implements caching to prevent duplicate fetches
 */
export const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  try {
    // Check cache first
    const cached = courierHistoryCache.get(mobileNumber);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    // Check if there's already a request in flight for this number
    const existingRequest = inflightRequests.get(mobileNumber);
    if (existingRequest) {
      return existingRequest;
    }

    // Create new request
    const requestPromise = (async () => {
      try {
        // Call our backend proxy API instead of third-party API directly
        const response = await fetch(
          `/api/courier-history?phone=${encodeURIComponent(mobileNumber)}`,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(`API request failed with status ${response.status}`);
        }

        const result = await response.json();

        // Extract data from success response format
        const data = result.data || result;

        // Cache the result
        courierHistoryCache.set(mobileNumber, {
          data,
          timestamp: Date.now(),
        });

        return data;
      } finally {
        // Remove from inflight requests when done
        inflightRequests.delete(mobileNumber);
      }
    })();

    // Store the promise to prevent duplicate requests
    inflightRequests.set(mobileNumber, requestPromise);

    return requestPromise;
  } catch (error) {
    console.error("Error fetching courier history:", error);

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
};

/**
 * Batch fetch courier history for multiple phone numbers
 * Uses controlled concurrency to avoid overwhelming the API
 */
export const fetchBatchCourierHistory = async (
  phoneNumbers: string[],
  batchSize: number = 10
): Promise<Map<string, FraudCheckResult>> => {
  const historyMap = new Map<string, FraudCheckResult>();
  const uniquePhones = Array.from(new Set(phoneNumbers.filter(Boolean)));

  for (let i = 0; i < uniquePhones.length; i += batchSize) {
    const batch = uniquePhones.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (phone) => {
        const history = await fetchCourierHistory(phone);
        return { phone, history };
      })
    );

    // Store successful results
    results.forEach((result) => {
      if (result.status === "fulfilled" && result.value.history) {
        historyMap.set(result.value.phone, result.value.history);
      }
    });
  }

  return historyMap;
};
